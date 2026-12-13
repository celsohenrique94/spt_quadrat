import { ordemAlfabetica } from "@/lib/ordemAlfabetica";
import { prisma } from "@/lib/prisma";
import { listarOpcoes } from "@/lib/tabelasOpcoes";

export interface TemplateCadastrado {
  id: number;
  titulo: string;
  contratoId: number;
  atividadeId: number;
  tipoArquivoId: number;
  versao: string;
  linkDownload: string;
  descricao: string;
  observacao: string | null;
}

export async function listarTemplates(): Promise<TemplateCadastrado[]> {
  const templates = await prisma.templateMaterial.findMany({
    select: {
      id: true,
      titulo: true,
      contratoId: true,
      atividadeId: true,
      tipoArquivoId: true,
      versao: true,
      linkDownload: true,
      descricao: true,
      observacao: true,
    },
  });
  return templates.toSorted((primeiro, segundo) => ordemAlfabetica.compare(primeiro.titulo, segundo.titulo));
}

export async function listarOpcoesTemplate() {
  const [contratos, atividades, tiposArquivo] = await Promise.all([
    listarOpcoes("contratos"),
    listarOpcoes("atividades"),
    listarOpcoes("tipos-arquivo"),
  ]);
  return { contratos, atividades, tiposArquivo };
}

export type OpcoesTemplate = Awaited<ReturnType<typeof listarOpcoesTemplate>>;
