import type { SituacaoOrdemServico } from "@/generated/prisma/client";
import {
  formatarCep,
  formatarCpfCnpj,
  formatarTelefone,
  lerCopiaFinal,
  montarCopiaFinal,
  type CopiaFinalOrdemServico,
} from "@/lib/ordensServico";
import { prisma } from "@/lib/prisma";
import { listarOpcoes } from "@/lib/tabelasOpcoes";
import { opcaoSelecionada } from "@/lib/validacoes";

// Leituras das ordens de serviço para as telas do admin. Uma OS concluída ou cancelada é mostrada pela cópia final,
// e não pelos dados atuais do cliente e das opções.

// Número da OS vindo do endereço da página ("/admin/ordens-servico/37"). null: não é um número de OS.
export function lerNumeroOrdem(texto: string) {
  if (!/^\d+$/.test(texto)) return null;
  const numero = opcaoSelecionada.safeParse(texto);
  return numero.success ? numero.data : null;
}

export interface OrdemServicoResumo {
  numero: number;
  situacao: SituacaoOrdemServico;
  dataInicio: string;
  tipoServico: string;
  cliente: { nome: string; cpfCnpj: string };
}

// Da mais nova para a mais antiga.
export async function listarOrdensServico(): Promise<OrdemServicoResumo[]> {
  const ordens = await prisma.ordemServico.findMany({
    orderBy: { id: "desc" },
    select: {
      id: true,
      situacao: true,
      dataInicio: true,
      copiaFinal: true,
      tipoServico: { select: { nome: true } },
      cliente: { select: { nome: true, cpfCnpj: true } },
    },
  });
  return ordens.map((ordem) => {
    const copia = lerCopiaFinal(ordem.copiaFinal);
    return {
      numero: ordem.id,
      situacao: ordem.situacao,
      dataInicio: copia?.dataInicio ?? ordem.dataInicio.toISOString().slice(0, 10),
      tipoServico: copia?.tipoServico ?? ordem.tipoServico.nome,
      cliente: copia ? { nome: copia.cliente.nome, cpfCnpj: copia.cliente.cpfCnpj } : ordem.cliente,
    };
  });
}

export type OrdemServicoDetalhe = Omit<CopiaFinalOrdemServico, "situacao"> & { situacao: SituacaoOrdemServico };

// null: a OS não existe. detalhe null: a cópia final de uma OS finalizada tem formato inesperado.
export async function buscarOrdemServico(
  numero: number,
): Promise<{ situacao: SituacaoOrdemServico; detalhe: OrdemServicoDetalhe | null } | null> {
  const ordem = await prisma.ordemServico.findUnique({
    where: { id: numero },
    select: {
      id: true,
      situacao: true,
      dataInicio: true,
      prazoDias: true,
      equipe: true,
      descricao: true,
      observacao: true,
      copiaFinal: true,
      cliente: true,
      endereco: true,
      tipoServico: { select: { nome: true } },
      equipamentos: { select: { categoriaEquipamento: { select: { nome: true } } } },
    },
  });
  if (!ordem) return null;
  if (ordem.situacao !== "EM_ANDAMENTO") return { situacao: ordem.situacao, detalhe: lerCopiaFinal(ordem.copiaFinal) };
  // Em andamento: a mesma forma da cópia final, montada com os dados atuais (a situação passada é trocada logo depois).
  return {
    situacao: ordem.situacao,
    detalhe: { ...montarCopiaFinal(ordem, { situacao: "CANCELADA" }), situacao: ordem.situacao },
  };
}

// Valores do formulário de edição, no mesmo formato que a ação devolve para a tela (equipamentos: "4,1").
export async function buscarOrdemParaEdicao(
  numero: number,
): Promise<{ situacao: SituacaoOrdemServico; valores: Record<string, string> } | null> {
  const ordem = await prisma.ordemServico.findUnique({
    where: { id: numero },
    select: {
      situacao: true,
      tipoServicoId: true,
      equipe: true,
      dataInicio: true,
      prazoDias: true,
      descricao: true,
      observacao: true,
      cliente: true,
      endereco: true,
      equipamentos: { select: { categoriaEquipamentoId: true } },
    },
  });
  if (!ordem) return null;
  const { cliente, endereco } = ordem;
  return {
    situacao: ordem.situacao,
    valores: {
      id: String(numero),
      cpfCnpj: formatarCpfCnpj(cliente.cpfCnpj),
      nome: cliente.nome,
      contato: cliente.contato ?? "",
      telefone: cliente.telefone ? formatarTelefone(cliente.telefone) : "",
      email: cliente.email ?? "",
      endereco: endereco.endereco,
      bairro: endereco.bairro,
      cidade: endereco.cidade,
      uf: endereco.uf,
      cep: formatarCep(endereco.cep),
      tipoServicoId: String(ordem.tipoServicoId),
      equipamentos: ordem.equipamentos.map(({ categoriaEquipamentoId }) => categoriaEquipamentoId).join(","),
      equipe: ordem.equipe,
      dataInicio: ordem.dataInicio.toISOString().slice(0, 10),
      prazoDias: String(ordem.prazoDias),
      descricao: ordem.descricao,
      observacao: ordem.observacao ?? "",
    },
  };
}

export async function listarOpcoesOrdemServico() {
  const [tiposServico, equipamentos] = await Promise.all([
    listarOpcoes("tipos-servico"),
    listarOpcoes("categorias-equipamento"),
  ]);
  return { tiposServico, equipamentos };
}

export type OpcoesOrdemServico = Awaited<ReturnType<typeof listarOpcoesOrdemServico>>;
