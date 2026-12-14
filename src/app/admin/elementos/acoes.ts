"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh, updateTag } from "next/cache";
import { MARCADORES_CACHE } from "@/lib/consulta";
import { CODIGOS_PRISMA, codigoErroPrisma, constraintRecusada } from "@/lib/errosBanco";
import {
  MENSAGENS_FALHA,
  MENSAGENS_SUCESSO,
  falhaGeral,
  type EstadoFormulario,
  type ModoFormulario,
} from "@/lib/estadoFormulario";
import { prisma } from "@/lib/prisma";
import {
  MENSAGENS,
  errosPorCampo,
  esquemaElementoCampo,
  esquemaRepresentacaoDesenho,
  opcaoSelecionada,
} from "@/lib/validacoes";

const CAMPOS_ELEMENTO = [
  "codigo",
  "nome",
  "tipoElementoId",
  "categoriaElementoId",
  "descricao",
  "linkFoto",
  "linkVideo",
  "observacao",
];

const CAMPOS_REPRESENTACAO = ["descricao", "linkSimbolo", "linkVideo", "observacao"];

// Os campos da parte Desenho têm nomes iguais aos da parte Campo (descricao, linkVideo...);
// no formulário eles levam este prefixo para não se misturarem.
const PREFIXO_DESENHO = "desenho.";

const CAMPO_POR_CONSTRAINT: Record<string, string> = {
  uq_elementos_campo_codigo: "codigo",
  uq_elementos_campo_slug: "nome",
  fk_elementos_campo_tipo_elemento: "tipoElementoId",
  fk_elementos_campo_categoria_elemento: "categoriaElementoId",
};

function comPrefixoDesenho(erros: Record<string, string>) {
  return Object.fromEntries(Object.entries(erros).map(([campo, erro]) => [PREFIXO_DESENHO + campo, erro]));
}

export async function salvarElemento(
  modo: ModoFormulario,
  _estadoAnterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  const campos = [
    ...(modo === "editar" ? ["id"] : []),
    ...CAMPOS_ELEMENTO,
    ...CAMPOS_REPRESENTACAO.map((campo) => PREFIXO_DESENHO + campo),
  ];
  const valores = Object.fromEntries(campos.map((campo) => [campo, String(formulario.get(campo) ?? "")]));
  const falhar = (erros: Record<string, string>): EstadoFormulario => ({ situacao: "erro", erros, valores });
  // Só quem entrou no painel pode gravar. As páginas também são protegidas (src/proxy.ts), mas a ação pode
  // ser chamada direto, sem passar pela página. A conferência vem depois de ler o formulário para que, se a
  // sessão tiver terminado, o que foi digitado volte para a tela.
  const { userId } = await auth();
  if (!userId) return falhaGeral(MENSAGENS_FALHA.sessaoEncerrada, valores);

  const idEscolhido = modo === "editar" ? opcaoSelecionada.safeParse(valores.id) : undefined;
  const validacaoElemento = esquemaElementoCampo.safeParse(valores);
  const validacaoRepresentacao = esquemaRepresentacaoDesenho.safeParse(
    Object.fromEntries(CAMPOS_REPRESENTACAO.map((campo) => [campo, valores[PREFIXO_DESENHO + campo]])),
  );
  const erros = {
    ...(idEscolhido?.success === false && { id: MENSAGENS.selecione }),
    ...(!validacaoElemento.success && errosPorCampo(validacaoElemento.error)),
    ...(!validacaoRepresentacao.success && comPrefixoDesenho(errosPorCampo(validacaoRepresentacao.error))),
  };
  if (!validacaoElemento.success || !validacaoRepresentacao.success || Object.keys(erros).length > 0) {
    return falhar(erros);
  }

  const elemento = validacaoElemento.data;
  const representacao = validacaoRepresentacao.data;
  try {
    // Gravação aninhada: elemento e representação entram juntos ou nenhum entra.
    if (idEscolhido?.success) {
      await prisma.elementoCampo.update({
        where: { id: idEscolhido.data },
        data: {
          ...elemento,
          representacaoDesenho: { upsert: { create: representacao, update: representacao } },
        },
      });
    } else {
      await prisma.elementoCampo.create({
        data: { ...elemento, representacaoDesenho: { create: representacao } },
      });
    }
  } catch (erro) {
    const campo = CAMPO_POR_CONSTRAINT[constraintRecusada(erro) ?? ""];
    switch (codigoErroPrisma(erro)) {
      case CODIGOS_PRISMA.valorRepetido:
        if (campo === "codigo") return falhar({ codigo: MENSAGENS.jaExiste(elemento.codigo) });
        if (campo === "nome") return falhar({ nome: MENSAGENS.jaExiste(elemento.nome) });
        break;
      // A opção escolhida deixou de existir entre abrir a tela e salvar.
      case CODIGOS_PRISMA.ligacaoInexistente:
        if (campo) return falhar({ [campo]: MENSAGENS.selecione });
        break;
      case CODIGOS_PRISMA.registroInexistente:
        return falhar({ id: MENSAGENS.selecione });
    }
    // Qualquer outra falha (ex.: banco fora do ar) vai para o log do servidor; a tela mostra um aviso e
    // mantém o que foi digitado.
    console.error("Falha ao salvar o elemento:", erro);
    return falhaGeral(MENSAGENS_FALHA.salvar, valores);
  }

  // Atualiza as listas da tela (a busca do Editar passa a mostrar o código e o nome novos).
  refresh();
  // Renova na hora as páginas de consulta que mostram esse assunto.
  updateTag(MARCADORES_CACHE.elementos);
  return {
    situacao: "sucesso",
    mensagem: MENSAGENS_SUCESSO[modo],
    erros: {},
    valores: modo === "registrar" ? {} : valores,
  };
}
