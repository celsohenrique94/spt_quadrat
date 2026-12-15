import { cacheLife, cacheTag } from "next/cache";
import { ordemAlfabetica } from "@/lib/ordemAlfabetica";
import type { PassoCadastrado } from "@/lib/passosFormulario";
import { prisma } from "@/lib/prisma";

// Leituras das páginas de consulta. Ficam guardadas em cache e se renovam sozinhas a cada 1 hora
// (perfil "hours"), o que cobre mudanças feitas direto no Supabase, como desativar um registro.
// Cada Salvar do admin renova na hora o assunto que mudou, com updateTag(MARCADORES_CACHE.<assunto>).
export const MARCADORES_CACHE = {
  elementos: "consulta-elementos",
  tutoriais: "consulta-tutoriais",
  procedimentos: "consulta-procedimentos",
  templates: "consulta-templates",
} as const;

// O banco aceita qualquer JSON na coluna, mas só o servidor grava nela, sempre no formato
// conferido pelo esquemaPassos.
const comoPassos = (passos: unknown) => passos as PassoCadastrado[];

export async function listarElementosConsulta() {
  "use cache";
  cacheLife("hours");
  cacheTag(MARCADORES_CACHE.elementos);

  const elementos = await prisma.elementoCampo.findMany({
    where: { ativo: true },
    select: {
      id: true,
      codigo: true,
      nome: true,
      slug: true,
      descricao: true,
      linkFoto: true,
      linkVideo: true,
      observacao: true,
      tipoElemento: { select: { nome: true } },
      categoriaElemento: { select: { nome: true } },
    },
  });
  return elementos.toSorted((primeiro, segundo) => ordemAlfabetica.compare(primeiro.codigo, segundo.codigo));
}

export type ElementoConsulta = Awaited<ReturnType<typeof listarElementosConsulta>>[number];

// Só os elementos com alguma orientação de desenho: todo elemento tem a parte Desenho, mesmo em branco.
export async function listarRepresentacoesConsulta() {
  "use cache";
  cacheLife("hours");
  cacheTag(MARCADORES_CACHE.elementos);

  const elementos = await prisma.elementoCampo.findMany({
    where: {
      ativo: true,
      representacaoDesenho: {
        is: {
          OR: [
            { descricao: { not: null } },
            { linkSimbolo: { not: null } },
            { linkVideo: { not: null } },
            { observacao: { not: null } },
          ],
        },
      },
    },
    select: {
      id: true,
      codigo: true,
      nome: true,
      slug: true,
      representacaoDesenho: {
        select: { descricao: true, linkSimbolo: true, linkVideo: true, observacao: true },
      },
    },
  });
  return elementos
    .flatMap(({ representacaoDesenho, ...elemento }) =>
      representacaoDesenho ? [{ ...elemento, ...representacaoDesenho }] : [],
    )
    .toSorted((primeiro, segundo) => ordemAlfabetica.compare(primeiro.codigo, segundo.codigo));
}

export type RepresentacaoConsulta = Awaited<ReturnType<typeof listarRepresentacoesConsulta>>[number];

// Cada software cadastrado em Opções → Softwares tem a sua página. Salvar um software nas Opções renova o
// marcador dos tutoriais, e ele aparece na hora na barra lateral e na página inicial.
export async function listarSoftwaresConsulta() {
  "use cache";
  cacheLife("hours");
  cacheTag(MARCADORES_CACHE.tutoriais);

  const softwares = await prisma.software.findMany({ select: { nome: true, slug: true } });
  return softwares
    .map((software) => ({ ...software, caminho: `/softwares/${software.slug}` }))
    .toSorted((primeiro, segundo) => ordemAlfabetica.compare(primeiro.nome, segundo.nome));
}

export type SoftwareConsulta = Awaited<ReturnType<typeof listarSoftwaresConsulta>>[number];

// A barra lateral fica no layout de todas as páginas, inclusive as do admin: se o banco falhar, o site continua
// de pé, só sem os softwares no menu.
export async function listarSoftwaresMenu(): Promise<SoftwareConsulta[]> {
  try {
    return await listarSoftwaresConsulta();
  } catch (erro) {
    console.error("Falha ao ler os softwares do menu:", erro);
    return [];
  }
}

export async function listarTutoriaisConsulta(slugSoftware: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(MARCADORES_CACHE.tutoriais);

  const tutoriais = await prisma.tutorial.findMany({
    where: { ativo: true, categoriaTutorial: { software: { slug: slugSoftware } } },
    select: {
      id: true,
      rotulo: true,
      titulo: true,
      slug: true,
      comando: true,
      descricao: true,
      linkVideo: true,
      passos: true,
      observacao: true,
      categoriaTutorial: { select: { nome: true } },
    },
  });
  return tutoriais
    .map((tutorial) => ({ ...tutorial, passos: comoPassos(tutorial.passos) }))
    .toSorted((primeiro, segundo) => ordemAlfabetica.compare(primeiro.titulo, segundo.titulo));
}

export type TutorialConsulta = Awaited<ReturnType<typeof listarTutoriaisConsulta>>[number];

// Categoria → equipamentos → procedimentos, só com o que tem procedimento ativo.
export async function listarEquipamentosConsulta() {
  "use cache";
  cacheLife("hours");
  cacheTag(MARCADORES_CACHE.procedimentos);

  const categorias = await prisma.categoriaEquipamento.findMany({
    select: {
      id: true,
      nome: true,
      equipamentos: {
        select: {
          id: true,
          nome: true,
          slug: true,
          procedimentosEquipamento: {
            where: { ativo: true },
            select: {
              id: true,
              titulo: true,
              slug: true,
              descricao: true,
              software: true,
              versaoSoftware: true,
              passos: true,
              observacao: true,
            },
          },
        },
      },
    },
  });
  const porNome = (primeiro: { nome: string }, segundo: { nome: string }) =>
    ordemAlfabetica.compare(primeiro.nome, segundo.nome);

  return categorias
    .map((categoria) => ({
      id: categoria.id,
      nome: categoria.nome,
      equipamentos: categoria.equipamentos
        .map((equipamento) => ({
          id: equipamento.id,
          nome: equipamento.nome,
          slug: equipamento.slug,
          procedimentos: equipamento.procedimentosEquipamento
            .map((procedimento) => ({ ...procedimento, passos: comoPassos(procedimento.passos) }))
            .toSorted((primeiro, segundo) => ordemAlfabetica.compare(primeiro.titulo, segundo.titulo)),
        }))
        .filter((equipamento) => equipamento.procedimentos.length > 0)
        .toSorted(porNome),
    }))
    .filter((categoria) => categoria.equipamentos.length > 0)
    .toSorted(porNome);
}

export type CategoriaEquipamentoConsulta = Awaited<ReturnType<typeof listarEquipamentosConsulta>>[number];

export async function listarTemplatesConsulta() {
  "use cache";
  cacheLife("hours");
  cacheTag(MARCADORES_CACHE.templates);

  const templates = await prisma.templateMaterial.findMany({
    where: { ativo: true },
    select: {
      id: true,
      titulo: true,
      descricao: true,
      versao: true,
      linkDownload: true,
      observacao: true,
      contrato: { select: { nome: true } },
      atividade: { select: { nome: true } },
      tipoArquivo: { select: { nome: true } },
    },
  });
  return templates.toSorted((primeiro, segundo) => ordemAlfabetica.compare(primeiro.titulo, segundo.titulo));
}

export type TemplateConsulta = Awaited<ReturnType<typeof listarTemplatesConsulta>>[number];
