import { ordemAlfabetica } from "@/lib/ordemAlfabetica";
import type { PassoCadastrado } from "@/lib/passosFormulario";
import { prisma } from "@/lib/prisma";
import { listarOpcoes } from "@/lib/tabelasOpcoes";

export interface ProcedimentoCadastrado {
  id: number;
  // O procedimento grava só o equipamento; a categoria vem por ele.
  categoriaEquipamentoId: number;
  equipamentoId: number;
  titulo: string;
  descricao: string;
  software: string | null;
  versaoSoftware: string | null;
  passos: PassoCadastrado[];
  observacao: string | null;
}

// Em ordem de título.
export async function listarProcedimentos(): Promise<ProcedimentoCadastrado[]> {
  const procedimentos = await prisma.procedimentoEquipamento.findMany({
    select: {
      id: true,
      equipamentoId: true,
      titulo: true,
      descricao: true,
      software: true,
      versaoSoftware: true,
      passos: true,
      observacao: true,
      equipamento: { select: { categoriaEquipamentoId: true } },
    },
  });
  return procedimentos
    .map(({ equipamento, passos, ...procedimento }) => ({
      ...procedimento,
      categoriaEquipamentoId: equipamento.categoriaEquipamentoId,
      // O banco aceita qualquer JSON na coluna, mas só o servidor grava nela, sempre no formato
      // conferido pelo esquemaPassos.
      passos: passos as unknown as PassoCadastrado[],
    }))
    .toSorted((primeiro, segundo) => ordemAlfabetica.compare(primeiro.titulo, segundo.titulo));
}

export async function listarOpcoesProcedimento() {
  const [categoriasEquipamento, equipamentos] = await Promise.all([
    listarOpcoes("categorias-equipamento"),
    listarOpcoes("equipamentos"),
  ]);
  return { categoriasEquipamento, equipamentos };
}

export type OpcoesProcedimento = Awaited<ReturnType<typeof listarOpcoesProcedimento>>;
