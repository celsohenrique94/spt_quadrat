"use server";

import { refresh } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { buscarTabelaOpcao } from "@/lib/tabelasOpcoes";
import { MENSAGENS, opcaoSelecionada } from "@/lib/validacoes";

export type ModoFormularioOpcao = "registrar" | "editar";

export interface EstadoFormularioOpcao {
  situacao: "inicial" | "erro" | "sucesso";
  mensagem?: string;
  erros: Record<string, string>;
  // O que foi digitado volta para a tela quando há erro, para não ter que digitar de novo.
  valores: Record<string, string>;
}

const CODIGOS_PRISMA = {
  valorRepetido: "P2002",
  ligacaoInexistente: "P2003",
  registroInexistente: "P2025",
};

function codigoErroPrisma(erro: unknown) {
  return erro instanceof Prisma.PrismaClientKnownRequestError ? erro.code : undefined;
}

// TODO(Clerk): conferir aqui se quem chamou é o admin. Até lá, o site não pode ir para a internet.
export async function salvarOpcao(
  chaveTabela: string,
  modo: ModoFormularioOpcao,
  _estadoAnterior: EstadoFormularioOpcao,
  formulario: FormData,
): Promise<EstadoFormularioOpcao> {
  const tabela = buscarTabelaOpcao(chaveTabela);
  if (!tabela) throw new Error(`Tabela de opções desconhecida: ${chaveTabela}`);

  const campos = ["nome", ...(tabela.pai ? [tabela.pai.campo] : []), ...(modo === "editar" ? ["id"] : [])];
  const valores = Object.fromEntries(campos.map((campo) => [campo, String(formulario.get(campo) ?? "")]));
  const falhar = (erros: Record<string, string>): EstadoFormularioOpcao => ({ situacao: "erro", erros, valores });

  const idEscolhido = modo === "editar" ? opcaoSelecionada.safeParse(valores.id) : undefined;
  const validacao = tabela.validar(valores);
  const erros = {
    ...(idEscolhido?.success === false && { id: MENSAGENS.selecione }),
    ...(!validacao.sucesso && validacao.erros),
  };
  if (!validacao.sucesso || Object.keys(erros).length > 0) return falhar(erros);

  try {
    await validacao.gravar(idEscolhido?.success ? idEscolhido.data : null);
  } catch (erro) {
    switch (codigoErroPrisma(erro)) {
      case CODIGOS_PRISMA.valorRepetido:
        return falhar({ nome: MENSAGENS.jaExiste(validacao.nome) });
      // A opção escolhida deixou de existir entre abrir a tela e salvar.
      case CODIGOS_PRISMA.ligacaoInexistente:
        if (tabela.pai) return falhar({ [tabela.pai.campo]: MENSAGENS.selecione });
        break;
      case CODIGOS_PRISMA.registroInexistente:
        return falhar({ id: MENSAGENS.selecione });
    }
    throw erro;
  }

  // Atualiza as listas da tela (o select do Editar passa a mostrar o nome novo).
  refresh();
  return modo === "registrar"
    ? { situacao: "sucesso", mensagem: "Registro concluído.", erros: {}, valores: {} }
    : { situacao: "sucesso", mensagem: "Edição concluída.", erros: {}, valores };
}
