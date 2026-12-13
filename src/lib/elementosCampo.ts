import { ordemAlfabetica } from "@/lib/ordemAlfabetica";
import { prisma } from "@/lib/prisma";
import { listarOpcoes } from "@/lib/tabelasOpcoes";

export interface RepresentacaoCadastrada {
  descricao: string | null;
  linkSimbolo: string | null;
  linkVideo: string | null;
  observacao: string | null;
}

export interface ElementoCadastrado {
  id: number;
  codigo: string;
  nome: string;
  tipoElementoId: number;
  categoriaElementoId: number;
  descricao: string | null;
  linkFoto: string | null;
  linkVideo: string | null;
  observacao: string | null;
  representacaoDesenho: RepresentacaoCadastrada | null;
}

// Em ordem de código, como no site.
export async function listarElementos(): Promise<ElementoCadastrado[]> {
  const elementos = await prisma.elementoCampo.findMany({
    select: {
      id: true,
      codigo: true,
      nome: true,
      tipoElementoId: true,
      categoriaElementoId: true,
      descricao: true,
      linkFoto: true,
      linkVideo: true,
      observacao: true,
      representacaoDesenho: {
        select: { descricao: true, linkSimbolo: true, linkVideo: true, observacao: true },
      },
    },
  });
  return elementos.toSorted((primeiro, segundo) => ordemAlfabetica.compare(primeiro.codigo, segundo.codigo));
}

export async function listarOpcoesElemento() {
  const [tiposElemento, categoriasElemento] = await Promise.all([
    listarOpcoes("tipos-elemento"),
    listarOpcoes("categorias-elemento"),
  ]);
  return { tiposElemento, categoriasElemento };
}

export type OpcoesElemento = Awaited<ReturnType<typeof listarOpcoesElemento>>;
