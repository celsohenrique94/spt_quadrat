"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { Prisma } from "@/generated/prisma/client";
import { cpfCnpjValido, limparCpfCnpj } from "@/lib/cpfCnpj";
import { CODIGOS_PRISMA, codigoErroPrisma, constraintRecusada } from "@/lib/errosBanco";
import {
  MENSAGENS_FALHA,
  MENSAGENS_SUCESSO,
  falhaGeral,
  type EstadoFormulario,
  type ModoFormulario,
} from "@/lib/estadoFormulario";
import { formatarTelefone, montarCopiaFinal, SEPARADOR_EQUIPES } from "@/lib/ordensServico";
import { prisma } from "@/lib/prisma";
import {
  MENSAGENS,
  errosPorCampo,
  esquemaCancelamento,
  esquemaConclusao,
  esquemaOrdemServico,
  opcaoSelecionada,
} from "@/lib/validacoes";

// As OS ficam só no admin: nenhuma página de consulta precisa ser renovada (sem updateTag).

const CAMPOS_ORDEM_SERVICO = [
  "cpfCnpj",
  "nome",
  "contato",
  "telefone",
  "email",
  "endereco",
  "bairro",
  "cidade",
  "uf",
  "cep",
  "tipoServicoId",
  "dataInicio",
  "prazoDias",
  "descricao",
  "observacao",
];

const CAMPO_POR_CONSTRAINT: Record<string, string> = {
  fk_ordens_servico_tipo_servico: "tipoServicoId",
  fk_ordens_servico_equipamentos_categoria_equipamento: "equipamentos",
};

// Recusas descobertas dentro da transação; desfazem tudo o que ela já tinha gravado.
class OrdemServicoRecusada extends Error {
  constructor(readonly motivo: "inexistente" | "finalizada") {
    super(motivo);
  }
}

const SITUACAO_EDITAVEL = "EM_ANDAMENTO";

// Confere, dentro da transação, se a OS existe e ainda está em andamento.
async function conferirEditavel(transacao: Prisma.TransactionClient, id: number) {
  const ordem = await transacao.ordemServico.findUnique({ where: { id }, select: { situacao: true } });
  if (!ordem) throw new OrdemServicoRecusada("inexistente");
  if (ordem.situacao !== SITUACAO_EDITAVEL) throw new OrdemServicoRecusada("finalizada");
}

export async function salvarOrdemServico(
  modo: ModoFormulario,
  _estadoAnterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  const campos = [...(modo === "editar" ? ["id"] : []), ...CAMPOS_ORDEM_SERVICO];
  const equipamentosMarcados = formulario.getAll("equipamentos").map(String);
  const equipes = formulario.getAll("equipe").map(String);
  // Os equipamentos marcados voltam para a tela separados por vírgula ("4,1"), e as equipes uma por linha,
  // porque os valores são textos.
  const valores: Record<string, string> = {
    ...Object.fromEntries(campos.map((campo) => [campo, String(formulario.get(campo) ?? "")])),
    equipamentos: equipamentosMarcados.join(","),
    equipe: equipes.join(SEPARADOR_EQUIPES),
  };
  const falhar = (erros: Record<string, string>): EstadoFormulario => ({ situacao: "erro", erros, valores });
  // Só quem entrou no painel pode gravar. As páginas também são protegidas (src/proxy.ts), mas a ação pode
  // ser chamada direto, sem passar pela página. A conferência vem depois de ler o formulário para que, se a
  // sessão tiver terminado, o que foi digitado volte para a tela.
  const { userId } = await auth();
  if (!userId) return falhaGeral(MENSAGENS_FALHA.sessaoEncerrada, valores);

  const idEscolhido = modo === "editar" ? opcaoSelecionada.safeParse(valores.id) : undefined;
  const validacao = esquemaOrdemServico.safeParse({ ...valores, equipamentos: equipamentosMarcados, equipe: equipes });
  const erros = {
    ...(idEscolhido?.success === false && { id: MENSAGENS.selecione }),
    ...(!validacao.success && errosPorCampo(validacao.error)),
  };
  if (!validacao.success || Object.keys(erros).length > 0) return falhar(erros);

  const { cliente, endereco, ordem, equipamentos } = validacao.data;
  let numero: number;
  try {
    // Tudo numa transação: cliente, endereço, OS e equipamentos entram juntos, ou nada entra.
    numero = await prisma.$transaction(async (transacao) => {
      // O cliente é encontrado pelo CPF/CNPJ; se voltou com dados novos, o cadastro é atualizado.
      const { cpfCnpj, ...dadosCliente } = cliente;
      const { id: clienteId } = await transacao.cliente.upsert({
        where: { cpfCnpj },
        create: cliente,
        update: dadosCliente,
        select: { id: true },
      });
      // Um endereço gravado nunca é editado: o mesmo endereço é reaproveitado, um diferente é criado.
      const { id: enderecoId } = await transacao.endereco.upsert({
        where: { enderecoPadronizado: endereco.enderecoPadronizado },
        create: endereco,
        update: {},
        select: { id: true },
      });
      const ligacoes = { ...ordem, clienteId, enderecoId };
      const equipamentosDaOrdem = equipamentos.map((categoriaEquipamentoId) => ({ categoriaEquipamentoId }));

      if (!idEscolhido?.success) {
        const criada = await transacao.ordemServico.create({
          data: { ...ligacoes, equipamentos: { create: equipamentosDaOrdem } },
          select: { id: true },
        });
        return criada.id;
      }

      const id = idEscolhido.data;
      await conferirEditavel(transacao, id);
      // A situação entra no filtro: se a OS for finalizada no meio do caminho, a edição não acontece.
      await transacao.ordemServico.update({
        where: { id, situacao: SITUACAO_EDITAVEL },
        data: { ...ligacoes, equipamentos: { deleteMany: {}, create: equipamentosDaOrdem } },
      });
      return id;
    });
  } catch (erro) {
    if (erro instanceof OrdemServicoRecusada) {
      if (erro.motivo === "inexistente") return falhar({ id: MENSAGENS.selecione });
      return falhaGeral(MENSAGENS_FALHA.ordemFinalizada, valores);
    }
    switch (codigoErroPrisma(erro)) {
      // O tipo de serviço ou um equipamento escolhido deixou de existir entre abrir a tela e salvar.
      case CODIGOS_PRISMA.ligacaoInexistente: {
        const campo = CAMPO_POR_CONSTRAINT[constraintRecusada(erro) ?? ""];
        if (campo) return falhar({ [campo]: MENSAGENS.selecione });
        break;
      }
      // A OS foi finalizada entre a conferência e a gravação.
      case CODIGOS_PRISMA.registroInexistente:
        return falhaGeral(MENSAGENS_FALHA.ordemFinalizada, valores);
    }
    // Qualquer outra falha (ex.: banco fora do ar) vai para o log do servidor; a tela mostra um aviso e
    // mantém o que foi digitado.
    console.error("Falha ao salvar a ordem de serviço:", erro);
    return falhaGeral(MENSAGENS_FALHA.salvar, valores);
  }

  // Atualiza as listas da tela.
  refresh();
  // Fora do try: o redirect funciona lançando um aviso para o Next, que o catch engoliria.
  if (modo === "registrar") redirect(`/admin/ordens-servico/${numero}`);
  return { situacao: "sucesso", mensagem: MENSAGENS_SUCESSO.editar, erros: {}, valores };
}

// ---------- Cliente já cadastrado ----------

// Só lê: ao digitar o CPF/CNPJ no formulário, preenche os dados do cliente que já existe. null: documento
// inválido, cliente novo ou sessão encerrada.
export async function buscarClientePorCpfCnpj(cpfCnpjDigitado: string) {
  const { userId } = await auth();
  if (!userId) return null;
  const cpfCnpj = limparCpfCnpj(String(cpfCnpjDigitado));
  if (!cpfCnpjValido(cpfCnpj)) return null;
  const cliente = await prisma.cliente.findUnique({
    where: { cpfCnpj },
    select: { nome: true, contato: true, telefone: true, email: true },
  });
  if (!cliente) return null;
  return {
    nome: cliente.nome,
    contato: cliente.contato ?? "",
    telefone: cliente.telefone ? formatarTelefone(cliente.telefone) : "",
    email: cliente.email ?? "",
  };
}

// ---------- Concluir e cancelar (estados finais) ----------

const SELECAO_ORDEM_COMPLETA = {
  id: true,
  situacao: true,
  dataInicio: true,
  prazoDias: true,
  equipe: true,
  descricao: true,
  observacao: true,
  cliente: true,
  endereco: true,
  tipoServico: { select: { nome: true } },
  equipamentos: { select: { categoriaEquipamento: { select: { nome: true } } } },
} as const;

type Finalizacao = Parameters<typeof montarCopiaFinal>[1];

async function finalizarOrdemServico(
  numeroOrdem: number,
  formulario: FormData,
  campos: string[],
  validar: (valores: Record<string, string>) => { erros: Record<string, string> } | { finalizacao: Finalizacao },
  mensagemSucesso: string,
): Promise<EstadoFormulario> {
  const valores = Object.fromEntries(campos.map((campo) => [campo, String(formulario.get(campo) ?? "")]));
  const { userId } = await auth();
  if (!userId) return falhaGeral(MENSAGENS_FALHA.sessaoEncerrada, valores);

  // O número vem preso à ação pela tela, mas pode ser trocado por quem chama a ação direto.
  const numero = opcaoSelecionada.safeParse(numeroOrdem);
  if (!numero.success) return falhaGeral(MENSAGENS_FALHA.salvar, valores);
  const validacao = validar(valores);
  if ("erros" in validacao) return { situacao: "erro", erros: validacao.erros, valores };

  try {
    await prisma.$transaction(async (transacao) => {
      const ordem = await transacao.ordemServico.findUnique({
        where: { id: numero.data },
        select: SELECAO_ORDEM_COMPLETA,
      });
      if (!ordem) throw new OrdemServicoRecusada("inexistente");
      if (ordem.situacao !== SITUACAO_EDITAVEL) throw new OrdemServicoRecusada("finalizada");

      const { finalizacao } = validacao;
      await transacao.ordemServico.update({
        where: { id: ordem.id, situacao: SITUACAO_EDITAVEL },
        data: {
          situacao: finalizacao.situacao,
          tempoServicoDias: finalizacao.tempoServicoDias ?? null,
          copiaFinal: montarCopiaFinal(ordem, finalizacao),
        },
      });
    });
  } catch (erro) {
    // OS já finalizada (talvez em outra aba), inclusive entre a leitura e a gravação. "inexistente" só acontece
    // com a ação chamada direto (uma OS nunca é excluída), e cai no aviso geral.
    const finalizada =
      (erro instanceof OrdemServicoRecusada && erro.motivo === "finalizada") ||
      codigoErroPrisma(erro) === CODIGOS_PRISMA.registroInexistente;
    if (finalizada) return falhaGeral(MENSAGENS_FALHA.ordemFinalizada, valores);
    console.error("Falha ao finalizar a ordem de serviço:", erro);
    return falhaGeral(MENSAGENS_FALHA.salvar, valores);
  }

  refresh();
  return { situacao: "sucesso", mensagem: mensagemSucesso, erros: {}, valores: {} };
}

export async function concluirOrdemServico(
  numeroOrdem: number,
  _estadoAnterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  return finalizarOrdemServico(
    numeroOrdem,
    formulario,
    ["numeroConfirmado", "tempoServicoDias"],
    (valores) => {
      const resultado = esquemaConclusao(numeroOrdem).safeParse(valores);
      if (!resultado.success) return { erros: errosPorCampo(resultado.error) };
      return { finalizacao: { situacao: "CONCLUIDA", tempoServicoDias: resultado.data.tempoServicoDias } };
    },
    "OS concluída.",
  );
}

export async function cancelarOrdemServico(
  numeroOrdem: number,
  _estadoAnterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  return finalizarOrdemServico(
    numeroOrdem,
    formulario,
    ["numeroConfirmado"],
    (valores) => {
      const resultado = esquemaCancelamento(numeroOrdem).safeParse(valores);
      if (!resultado.success) return { erros: errosPorCampo(resultado.error) };
      return { finalizacao: { situacao: "CANCELADA" } };
    },
    "OS cancelada.",
  );
}
