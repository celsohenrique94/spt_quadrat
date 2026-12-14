import { beforeEach, describe, expect, it, vi } from "vitest";
import { listarElementos } from "@/lib/elementosCampo";
import { listarProcedimentos } from "@/lib/procedimentosEquipamento";
import { listarOpcoes } from "@/lib/tabelasOpcoes";
import { listarTemplates } from "@/lib/templatesMateriais";
import { listarOpcoesTutorial, listarTutoriais } from "@/lib/tutoriais";

const { prismaSimulado } = vi.hoisted(() => {
  const modelo = () => ({ findMany: vi.fn() });
  return {
    prismaSimulado: {
      elementoCampo: modelo(),
      tutorial: modelo(),
      procedimentoEquipamento: modelo(),
      templateMaterial: modelo(),
      tipoElemento: modelo(),
      categoriaElemento: modelo(),
      software: modelo(),
      categoriaTutorial: modelo(),
      contrato: modelo(),
      atividade: modelo(),
      tipoArquivo: modelo(),
      categoriaEquipamento: modelo(),
      equipamento: modelo(),
      tipoServico: modelo(),
    },
  };
});

vi.mock("@/lib/prisma", () => ({ prisma: prismaSimulado }));

const PASSOS = [{ descricao: "Abrir o painel.", linkFoto: null, linkVideo: null }];

describe("leituras do painel admin (listas do Editar e dos selects)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Elementos: em ordem de código, com E2 antes de E10", async () => {
    prismaSimulado.elementoCampo.findMany.mockResolvedValue([
      { id: 1, codigo: "E10" },
      { id: 2, codigo: "árvore" },
      { id: 3, codigo: "E2" },
    ]);

    const elementos = await listarElementos();

    expect(elementos.map((elemento) => elemento.codigo)).toEqual(["árvore", "E2", "E10"]);
  });

  it("Tutoriais: trazem o software pela categoria e ficam em ordem de título", async () => {
    prismaSimulado.tutorial.findMany.mockResolvedValue([
      {
        id: 1,
        titulo: "Superfície",
        categoriaTutorialId: 5,
        passos: PASSOS,
        categoriaTutorial: { softwareId: 2, software: { nome: "Civil 3D" } },
      },
      {
        id: 2,
        titulo: "Alinhamento",
        categoriaTutorialId: 6,
        passos: [],
        categoriaTutorial: { softwareId: 3, software: { nome: "ClickUp" } },
      },
    ]);

    const tutoriais = await listarTutoriais();

    expect(tutoriais).toEqual([
      { id: 2, titulo: "Alinhamento", categoriaTutorialId: 6, passos: [], softwareId: 3, softwareNome: "ClickUp" },
      { id: 1, titulo: "Superfície", categoriaTutorialId: 5, passos: PASSOS, softwareId: 2, softwareNome: "Civil 3D" },
    ]);
  });

  it("Procedimentos: trazem a categoria pelo equipamento e ficam em ordem de título", async () => {
    prismaSimulado.procedimentoEquipamento.findMany.mockResolvedValue([
      { id: 1, titulo: "NTRIP", equipamentoId: 11, passos: PASSOS, equipamento: { categoriaEquipamentoId: 4 } },
      { id: 2, titulo: "Base e Rover", equipamentoId: 12, passos: [], equipamento: { categoriaEquipamentoId: 7 } },
    ]);

    const procedimentos = await listarProcedimentos();

    expect(procedimentos).toEqual([
      { id: 2, titulo: "Base e Rover", equipamentoId: 12, passos: [], categoriaEquipamentoId: 7 },
      { id: 1, titulo: "NTRIP", equipamentoId: 11, passos: PASSOS, categoriaEquipamentoId: 4 },
    ]);
  });

  it("Templates: em ordem de título", async () => {
    prismaSimulado.templateMaterial.findMany.mockResolvedValue([
      { id: 1, titulo: "Selo" },
      { id: 2, titulo: "Árvores" },
    ]);

    const templates = await listarTemplates();

    expect(templates.map((template) => template.titulo)).toEqual(["Árvores", "Selo"]);
  });

  it.each([
    ["tipos-elemento", prismaSimulado.tipoElemento],
    ["categorias-elemento", prismaSimulado.categoriaElemento],
    ["softwares", prismaSimulado.software],
    ["contratos", prismaSimulado.contrato],
    ["atividades", prismaSimulado.atividade],
    ["tipos-arquivo", prismaSimulado.tipoArquivo],
    ["categorias-equipamento", prismaSimulado.categoriaEquipamento],
    ["tipos-servico", prismaSimulado.tipoServico],
  ] as const)("Opções %s: em ordem alfabética, sem misturar acentos e maiúsculas", async (chave, modelo) => {
    modelo.findMany.mockResolvedValue([
      { id: 1, nome: "pmc" },
      { id: 2, nome: "Ônibus" },
      { id: 3, nome: "IPPUC" },
    ]);

    const opcoes = await listarOpcoes(chave);

    expect(opcoes).toEqual([
      { id: 3, nome: "IPPUC" },
      { id: 2, nome: "Ônibus" },
      { id: 1, nome: "pmc" },
    ]);
  });

  it("Opções que pertencem a outra tabela levam o id do pai, usado para filtrar o select", async () => {
    prismaSimulado.categoriaTutorial.findMany.mockResolvedValue([
      { id: 5, nome: "Superfícies", softwareId: 2 },
      { id: 6, nome: "Alinhamentos", softwareId: 2 },
    ]);
    prismaSimulado.equipamento.findMany.mockResolvedValue([{ id: 11, nome: "i93", categoriaEquipamentoId: 4 }]);

    expect(await listarOpcoes("categorias-tutorial")).toEqual([
      { id: 6, nome: "Alinhamentos", paiId: 2 },
      { id: 5, nome: "Superfícies", paiId: 2 },
    ]);
    expect(await listarOpcoes("equipamentos")).toEqual([{ id: 11, nome: "i93", paiId: 4 }]);
  });

  it("os selects do Tutorial recebem os softwares e as categorias juntos", async () => {
    prismaSimulado.software.findMany.mockResolvedValue([{ id: 2, nome: "Civil 3D" }]);
    prismaSimulado.categoriaTutorial.findMany.mockResolvedValue([{ id: 5, nome: "Superfícies", softwareId: 2 }]);

    expect(await listarOpcoesTutorial()).toEqual({
      softwares: [{ id: 2, nome: "Civil 3D" }],
      categoriasTutorial: [{ id: 5, nome: "Superfícies", paiId: 2 }],
    });
  });
});
