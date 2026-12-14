"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh, updateTag } from "next/cache";
import { MARCADORES_CACHE } from "@/lib/consulta";
import { CODIGOS_PRISMA, codigoErroPrisma } from "@/lib/errosBanco";
import {
  MENSAGENS_FALHA,
  MENSAGENS_SUCESSO,
  falhaGeral,
  type EstadoFormulario,
  type ModoFormulario,
} from "@/lib/estadoFormulario";
import type { ChaveTabelaOpcao } from "@/lib/listaTabelasOpcoes";
import { buscarTabelaOpcao } from "@/lib/tabelasOpcoes";
import { MENSAGENS, opcaoSelecionada } from "@/lib/validacoes";

// Assunto das páginas de consulta que mostram o nome de cada opção (ex.: o contrato aparece em Templates).
// null: nenhuma página de consulta mostra a opção (os tipos de serviço só aparecem nas OS, no admin).
const ASSUNTO_POR_TABELA: Record<ChaveTabelaOpcao, string | null> = {
  "tipos-elemento": MARCADORES_CACHE.elementos,
  "categorias-elemento": MARCADORES_CACHE.elementos,
  softwares: MARCADORES_CACHE.tutoriais,
  "categorias-tutorial": MARCADORES_CACHE.tutoriais,
  contratos: MARCADORES_CACHE.templates,
  atividades: MARCADORES_CACHE.templates,
  "tipos-arquivo": MARCADORES_CACHE.templates,
  "categorias-equipamento": MARCADORES_CACHE.procedimentos,
  equipamentos: MARCADORES_CACHE.procedimentos,
  "tipos-servico": null,
};

export async function salvarOpcao(
  chaveTabela: string,
  modo: ModoFormulario,
  _estadoAnterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  const tabela = buscarTabelaOpcao(chaveTabela);
  if (!tabela) throw new Error(`Tabela de opções desconhecida: ${chaveTabela}`);

  const campos = ["nome", ...(tabela.pai ? [tabela.pai.campo] : []), ...(modo === "editar" ? ["id"] : [])];
  const valores = Object.fromEntries(campos.map((campo) => [campo, String(formulario.get(campo) ?? "")]));
  const falhar = (erros: Record<string, string>): EstadoFormulario => ({ situacao: "erro", erros, valores });
  // Só quem entrou no painel pode gravar. As páginas também são protegidas (src/proxy.ts), mas a ação pode
  // ser chamada direto, sem passar pela página. A conferência vem depois de ler o formulário para que, se a
  // sessão tiver terminado, o que foi digitado volte para a tela.
  const { userId } = await auth();
  if (!userId) return falhaGeral(MENSAGENS_FALHA.sessaoEncerrada, valores);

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
    // Qualquer outra falha (ex.: banco fora do ar) vai para o log do servidor; a tela mostra um aviso e
    // mantém o que foi digitado.
    console.error("Falha ao salvar a opção:", erro);
    return falhaGeral(MENSAGENS_FALHA.salvar, valores);
  }

  // Atualiza as listas da tela (o select do Editar passa a mostrar o nome novo).
  refresh();
  // Renova na hora as páginas de consulta que mostram essa opção. A chave já foi conferida por buscarTabelaOpcao.
  const assunto = ASSUNTO_POR_TABELA[chaveTabela as ChaveTabelaOpcao];
  if (assunto) updateTag(assunto);
  return {
    situacao: "sucesso",
    mensagem: MENSAGENS_SUCESSO[modo],
    erros: {},
    valores: modo === "registrar" ? {} : valores,
  };
}
