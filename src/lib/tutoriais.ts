import { ordemAlfabetica } from "@/lib/ordemAlfabetica";
import type { PassoCadastrado } from "@/lib/passosFormulario";
import { prisma } from "@/lib/prisma";
import { listarOpcoes } from "@/lib/tabelasOpcoes";

export interface TutorialCadastrado {
  id: number;
  // O tutorial grava só a categoria; o software vem por ela.
  softwareId: number;
  softwareNome: string;
  categoriaTutorialId: number;
  rotulo: string;
  titulo: string;
  comando: string | null;
  descricao: string;
  linkVideo: string | null;
  passos: PassoCadastrado[];
  observacao: string | null;
}

// Em ordem de título.
export async function listarTutoriais(): Promise<TutorialCadastrado[]> {
  const tutoriais = await prisma.tutorial.findMany({
    select: {
      id: true,
      categoriaTutorialId: true,
      rotulo: true,
      titulo: true,
      comando: true,
      descricao: true,
      linkVideo: true,
      passos: true,
      observacao: true,
      categoriaTutorial: { select: { softwareId: true, software: { select: { nome: true } } } },
    },
  });
  return tutoriais
    .map(({ categoriaTutorial, passos, ...tutorial }) => ({
      ...tutorial,
      softwareId: categoriaTutorial.softwareId,
      softwareNome: categoriaTutorial.software.nome,
      // O banco aceita qualquer JSON na coluna, mas só o servidor grava nela, sempre no formato
      // conferido pelo esquemaPassos.
      passos: passos as unknown as PassoCadastrado[],
    }))
    .toSorted((primeiro, segundo) => ordemAlfabetica.compare(primeiro.titulo, segundo.titulo));
}

export async function listarOpcoesTutorial() {
  const [softwares, categoriasTutorial] = await Promise.all([
    listarOpcoes("softwares"),
    listarOpcoes("categorias-tutorial"),
  ]);
  return { softwares, categoriasTutorial };
}

export type OpcoesTutorial = Awaited<ReturnType<typeof listarOpcoesTutorial>>;
