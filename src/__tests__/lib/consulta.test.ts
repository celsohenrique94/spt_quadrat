import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  MARCADORES_CACHE,
  listarElementosConsulta,
  listarEquipamentosConsulta,
  listarRepresentacoesConsulta,
  listarSoftwaresConsulta,
  listarSoftwaresMenu,
  listarTemplatesConsulta,
  listarTutoriaisConsulta,
} from "@/lib/consulta";

const { prismaSimulado, cacheSimulado } = vi.hoisted(() => ({
  prismaSimulado: {
    elementoCampo: { findMany: vi.fn() },
    tutorial: { findMany: vi.fn() },
    software: { findMany: vi.fn() },
    categoriaEquipamento: { findMany: vi.fn() },
    templateMaterial: { findMany: vi.fn() },
  },
  cacheSimulado: { cacheLife: vi.fn(), cacheTag: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaSimulado }));
vi.mock("next/cache", () => cacheSimulado);

const PASSO = { descricao: "Ligar o receptor.", linkFoto: null, linkVideo: null };

function argumentosDaBusca(modelo: { findMany: ReturnType<typeof vi.fn> }) {
  return modelo.findMany.mock.calls[0][0];
}

describe("leituras das páginas de consulta", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Códigos e Elementos: só ativos, em ordem do código, guardados por 1 hora com o marcador do assunto", async () => {
    prismaSimulado.elementoCampo.findMany.mockResolvedValue([
      { id: 1, codigo: "PTO BUS" },
      { id: 2, codigo: "árvore" },
      { id: 3, codigo: "MF I" },
    ]);

    const elementos = await listarElementosConsulta();

    expect(argumentosDaBusca(prismaSimulado.elementoCampo).where).toEqual({ ativo: true });
    expect(elementos.map((elemento) => elemento.codigo)).toEqual(["árvore", "MF I", "PTO BUS"]);
    expect(cacheSimulado.cacheLife).toHaveBeenCalledWith("hours");
    expect(cacheSimulado.cacheTag).toHaveBeenCalledWith(MARCADORES_CACHE.elementos);
  });

  it("Procedimentos de Desenho: só elementos ativos com alguma orientação de desenho, com a parte Desenho junto", async () => {
    prismaSimulado.elementoCampo.findMany.mockResolvedValue([
      {
        id: 7,
        codigo: "PST QD",
        nome: "Poste Quadrado",
        representacaoDesenho: { descricao: "Bloco PST.", linkSimbolo: null, linkVideo: null, observacao: null },
      },
      {
        id: 3,
        codigo: "MF I",
        nome: "Meio-Fio Inferior",
        representacaoDesenho: { descricao: null, linkSimbolo: "https://x.dev/mf.png", linkVideo: null, observacao: null },
      },
    ]);

    const representacoes = await listarRepresentacoesConsulta();

    const { where } = argumentosDaBusca(prismaSimulado.elementoCampo);
    expect(where.ativo).toBe(true);
    expect(where.representacaoDesenho.is.OR).toEqual([
      { descricao: { not: null } },
      { linkSimbolo: { not: null } },
      { linkVideo: { not: null } },
      { observacao: { not: null } },
    ]);
    expect(representacoes).toEqual([
      { id: 3, codigo: "MF I", nome: "Meio-Fio Inferior", descricao: null, linkSimbolo: "https://x.dev/mf.png", linkVideo: null, observacao: null },
      { id: 7, codigo: "PST QD", nome: "Poste Quadrado", descricao: "Bloco PST.", linkSimbolo: null, linkVideo: null, observacao: null },
    ]);
    expect(cacheSimulado.cacheTag).toHaveBeenCalledWith(MARCADORES_CACHE.elementos);
  });

  it("Tutoriais: só os ativos do software pedido, em ordem do título", async () => {
    prismaSimulado.tutorial.findMany.mockResolvedValue([
      { id: 1, titulo: "Vetorização", passos: [PASSO] },
      { id: 2, titulo: "Criar Superfície", passos: [PASSO] },
    ]);

    const tutoriais = await listarTutoriaisConsulta("civil-3d");

    expect(argumentosDaBusca(prismaSimulado.tutorial).where).toEqual({
      ativo: true,
      categoriaTutorial: { software: { slug: "civil-3d" } },
    });
    expect(tutoriais.map((tutorial) => tutorial.titulo)).toEqual(["Criar Superfície", "Vetorização"]);
    expect(tutoriais[0].passos).toEqual([PASSO]);
    expect(cacheSimulado.cacheTag).toHaveBeenCalledWith(MARCADORES_CACHE.tutoriais);
  });

  it("Softwares: todos os cadastrados, em ordem do nome, cada um com o endereço da sua página", async () => {
    prismaSimulado.software.findMany.mockResolvedValue([
      { nome: "QGIS", slug: "qgis" },
      { nome: "ClickUp", slug: "clickup" },
      { nome: "Civil 3D", slug: "civil-3d" },
    ]);

    const softwares = await listarSoftwaresConsulta();

    expect(softwares).toEqual([
      { nome: "Civil 3D", slug: "civil-3d", caminho: "/softwares/civil-3d" },
      { nome: "ClickUp", slug: "clickup", caminho: "/softwares/clickup" },
      { nome: "QGIS", slug: "qgis", caminho: "/softwares/qgis" },
    ]);
    // Salvar um software nas Opções renova este marcador: é ele que faz o software novo aparecer no menu.
    expect(cacheSimulado.cacheTag).toHaveBeenCalledWith(MARCADORES_CACHE.tutoriais);
  });

  it("Softwares do menu: se o banco falhar, o site segue sem o grupo em vez de cair", async () => {
    const erroDoConsole = vi.spyOn(console, "error").mockImplementation(() => {});
    prismaSimulado.software.findMany.mockRejectedValue(new Error("banco fora do ar"));

    await expect(listarSoftwaresMenu()).resolves.toEqual([]);
    expect(erroDoConsole).toHaveBeenCalled();

    erroDoConsole.mockRestore();
  });

  it("Equipamentos: tira equipamentos sem procedimento ativo e categorias que ficaram vazias, tudo em ordem", async () => {
    const procedimento = (id: number, titulo: string) => ({
      id,
      titulo,
      descricao: "Descrição.",
      software: null,
      versaoSoftware: null,
      passos: [PASSO],
      observacao: null,
    });
    prismaSimulado.categoriaEquipamento.findMany.mockResolvedValue([
      {
        id: 1,
        nome: "GNSS",
        equipamentos: [
          { id: 11, nome: "i93", procedimentosEquipamento: [procedimento(2, "NTRIP"), procedimento(1, "Base e Rover")] },
          { id: 12, nome: "i73", procedimentosEquipamento: [] },
          { id: 13, nome: "Ébano", procedimentosEquipamento: [procedimento(3, "Ligar")] },
        ],
      },
      { id: 2, nome: "Estação Total", equipamentos: [{ id: 21, nome: "TS 16", procedimentosEquipamento: [] }] },
      { id: 3, nome: "Drone", equipamentos: [] },
    ]);

    const categorias = await listarEquipamentosConsulta();

    const consulta = argumentosDaBusca(prismaSimulado.categoriaEquipamento);
    expect(consulta.select.equipamentos.select.procedimentosEquipamento.where).toEqual({ ativo: true });
    expect(categorias).toHaveLength(1);
    expect(categorias[0].nome).toBe("GNSS");
    expect(categorias[0].equipamentos.map((equipamento) => equipamento.nome)).toEqual(["Ébano", "i93"]);
    expect(categorias[0].equipamentos[1].procedimentos.map((item) => item.titulo)).toEqual(["Base e Rover", "NTRIP"]);
    expect(cacheSimulado.cacheTag).toHaveBeenCalledWith(MARCADORES_CACHE.procedimentos);
  });

  it("Templates: só os ativos, em ordem do título", async () => {
    prismaSimulado.templateMaterial.findMany.mockResolvedValue([
      { id: 1, titulo: "Template Planialtimétrico" },
      { id: 2, titulo: "Carimbo Padrão" },
    ]);

    const templates = await listarTemplatesConsulta();

    expect(argumentosDaBusca(prismaSimulado.templateMaterial).where).toEqual({ ativo: true });
    expect(templates.map((template) => template.titulo)).toEqual(["Carimbo Padrão", "Template Planialtimétrico"]);
    expect(cacheSimulado.cacheTag).toHaveBeenCalledWith(MARCADORES_CACHE.templates);
  });
});
