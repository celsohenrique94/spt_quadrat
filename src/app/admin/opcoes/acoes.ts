"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh } from "next/cache";
import { CODIGOS_PRISMA, codigoErroPrisma } from "@/lib/errosBanco";
import { MENSAGENS_SUCESSO, type EstadoFormulario, type ModoFormulario } from "@/lib/estadoFormulario";
import { buscarTabelaOpcao } from "@/lib/tabelasOpcoes";
import { MENSAGENS, opcaoSelecionada } from "@/lib/validacoes";

export async function salvarOpcao(
  chaveTabela: string,
  modo: ModoFormulario,
  _estadoAnterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  // Só quem entrou no painel pode gravar. As páginas também são protegidas (src/proxy.ts), mas a ação
  // pode ser chamada direto, sem passar pela página.
  await auth.protect();
  const tabela = buscarTabelaOpcao(chaveTabela);
  if (!tabela) throw new Error(`Tabela de opções desconhecida: ${chaveTabela}`);

  const campos = ["nome", ...(tabela.pai ? [tabela.pai.campo] : []), ...(modo === "editar" ? ["id"] : [])];
  const valores = Object.fromEntries(campos.map((campo) => [campo, String(formulario.get(campo) ?? "")]));
  const falhar = (erros: Record<string, string>): EstadoFormulario => ({ situacao: "erro", erros, valores });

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
  return {
    situacao: "sucesso",
    mensagem: MENSAGENS_SUCESSO[modo],
    erros: {},
    valores: modo === "registrar" ? {} : valores,
  };
}
