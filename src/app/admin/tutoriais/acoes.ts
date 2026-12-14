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
import { errosComChaveDoPasso, passosDosValores, valoresDosPassos } from "@/lib/passosFormulario";
import { prisma } from "@/lib/prisma";
import { MENSAGENS, errosPorCampo, esquemaTutorial, opcaoSelecionada } from "@/lib/validacoes";

const CAMPOS_TUTORIAL = [
  "softwareId",
  "categoriaTutorialId",
  "rotulo",
  "titulo",
  "comando",
  "descricao",
  "linkVideo",
  "observacao",
];

const CAMPO_POR_CONSTRAINT: Record<string, string> = {
  uq_tutoriais_slug: "titulo",
  fk_tutoriais_categoria_tutorial: "categoriaTutorialId",
};

export async function salvarTutorial(
  modo: ModoFormulario,
  _estadoAnterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  const campos = [...(modo === "editar" ? ["id"] : []), ...CAMPOS_TUTORIAL];
  const passos = passosDosValores(
    Object.fromEntries([...formulario.entries()].map(([campo, valor]) => [campo, String(valor)])),
  );
  const valores = {
    ...Object.fromEntries(campos.map((campo) => [campo, String(formulario.get(campo) ?? "")])),
    ...valoresDosPassos(passos),
  };
  const falhar = (erros: Record<string, string>): EstadoFormulario => ({ situacao: "erro", erros, valores });
  // Só quem entrou no painel pode gravar. As páginas também são protegidas (src/proxy.ts), mas a ação pode
  // ser chamada direto, sem passar pela página. A conferência vem depois de ler o formulário para que, se a
  // sessão tiver terminado, o que foi digitado volte para a tela.
  const { userId } = await auth();
  if (!userId) return falhaGeral(MENSAGENS_FALHA.sessaoEncerrada, valores);

  const idEscolhido = modo === "editar" ? opcaoSelecionada.safeParse(valores.id) : undefined;
  // O software não é gravado: na tela ele só filtra as categorias. Mesmo assim precisa estar escolhido,
  // senão a Categoria fica bloqueada.
  const softwareEscolhido = opcaoSelecionada.safeParse(valores.softwareId);
  const validacao = esquemaTutorial.safeParse({ ...valores, passos });
  const erros = {
    ...(idEscolhido?.success === false && { id: MENSAGENS.selecione }),
    ...(!softwareEscolhido.success && { softwareId: MENSAGENS.selecione }),
    ...(!validacao.success && errosComChaveDoPasso(errosPorCampo(validacao.error), passos)),
  };
  if (!validacao.success || Object.keys(erros).length > 0) return falhar(erros);

  const tutorial = validacao.data;
  try {
    if (idEscolhido?.success) {
      await prisma.tutorial.update({ where: { id: idEscolhido.data }, data: tutorial });
    } else {
      await prisma.tutorial.create({ data: tutorial });
    }
  } catch (erro) {
    const campo = CAMPO_POR_CONSTRAINT[constraintRecusada(erro) ?? ""];
    switch (codigoErroPrisma(erro)) {
      case CODIGOS_PRISMA.valorRepetido:
        if (campo === "titulo") return falhar({ titulo: MENSAGENS.jaExiste(tutorial.titulo) });
        break;
      // A categoria escolhida deixou de existir entre abrir a tela e salvar.
      case CODIGOS_PRISMA.ligacaoInexistente:
        if (campo) return falhar({ [campo]: MENSAGENS.selecione });
        break;
      case CODIGOS_PRISMA.registroInexistente:
        return falhar({ id: MENSAGENS.selecione });
    }
    // Qualquer outra falha (ex.: banco fora do ar) vai para o log do servidor; a tela mostra um aviso e
    // mantém o que foi digitado.
    console.error("Falha ao salvar o tutorial:", erro);
    return falhaGeral(MENSAGENS_FALHA.salvar, valores);
  }

  // Atualiza as listas da tela (a busca do Editar passa a mostrar o título novo).
  refresh();
  // Renova na hora as páginas de consulta que mostram esse assunto.
  updateTag(MARCADORES_CACHE.tutoriais);
  return {
    situacao: "sucesso",
    mensagem: MENSAGENS_SUCESSO[modo],
    erros: {},
    valores: modo === "registrar" ? {} : valores,
  };
}
