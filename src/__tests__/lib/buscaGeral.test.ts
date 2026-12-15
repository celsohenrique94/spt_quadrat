import { beforeEach, describe, expect, it, vi } from "vitest";
import { montarIndiceBusca } from "@/lib/buscaGeral";

const { leiturasSimuladas } = vi.hoisted(() => ({
  leiturasSimuladas: {
    listarElementosConsulta: vi.fn(),
    listarRepresentacoesConsulta: vi.fn(),
    listarEquipamentosConsulta: vi.fn(),
    listarSoftwaresConsulta: vi.fn(),
    listarTutoriaisConsulta: vi.fn(),
    listarTemplatesConsulta: vi.fn(),
  },
}));

vi.mock("@/lib/consulta", () => leiturasSimuladas);

describe("montarIndiceBusca", () => {
  beforeEach(() => {
    leiturasSimuladas.listarElementosConsulta.mockResolvedValue([
      {
        slug: "poste-quadrado",
        codigo: "PST QD",
        nome: "Poste Quadrado",
        tipoElemento: { nome: "Ponto" },
        categoriaElemento: { nome: "Postes" },
      },
    ]);
    leiturasSimuladas.listarRepresentacoesConsulta.mockResolvedValue([
      { slug: "poste-quadrado", codigo: "PST QD", nome: "Poste Quadrado" },
    ]);
    leiturasSimuladas.listarEquipamentosConsulta.mockResolvedValue([
      {
        nome: "GNSS",
        equipamentos: [{ slug: "i93", nome: "i93", procedimentos: [{ slug: "ntrip", titulo: "NTRIP" }] }],
      },
    ]);
    leiturasSimuladas.listarSoftwaresConsulta.mockResolvedValue([
      { nome: "Civil 3D", slug: "civil-3d", caminho: "/softwares/civil-3d" },
      { nome: "QGIS", slug: "qgis", caminho: "/softwares/qgis" },
    ]);
    leiturasSimuladas.listarTutoriaisConsulta.mockImplementation(async (software: string) =>
      software === "civil-3d"
        ? [{ slug: "vetorizacao", rotulo: "VETOR", titulo: "Vetorização", comando: "PLINE", categoriaTutorial: { nome: "Desenho" } }]
        : [],
    );
    leiturasSimuladas.listarTemplatesConsulta.mockResolvedValue([
      {
        id: 7,
        titulo: "Template de Cadastro",
        contrato: { nome: "IPPUC" },
        atividade: { nome: "Cadastro" },
        tipoArquivo: { nome: "DWT" },
      },
    ]);
  });

  it("junta todas as seções, na ordem, e cada resultado leva ao item aberto na página dele", async () => {
    const indice = await montarIndiceBusca();

    expect(indice.map(({ secao, caminho }) => [secao, caminho])).toEqual([
      ["Códigos e Elementos", "/manual-campo?item=poste-quadrado"],
      ["Procedimentos de Desenho", "/manual-desenho/procedimentos?item=poste-quadrado"],
      ["Equipamentos e Procedimentos", "/manual-campo/equipamentos?equipamento=i93&item=ntrip"],
      ["Civil 3D", "/softwares/civil-3d?item=vetorizacao"],
      // Templates não têm item no endereço: o resultado leva à página deles.
      ["Templates e Materiais", "/manual-desenho/templates"],
    ]);
    // As chaves não se repetem, mesmo com o mesmo elemento em duas seções.
    expect(new Set(indice.map(({ chave }) => chave)).size).toBe(indice.length);
  });

  it("procura também na categoria, no equipamento, no comando e no contrato", async () => {
    const indice = await montarIndiceBusca();
    const textoDe = (secao: string) => indice.find((resultado) => resultado.secao === secao)?.textoBusca;

    expect(textoDe("Códigos e Elementos")).toContain("Postes");
    expect(textoDe("Equipamentos e Procedimentos")).toContain("GNSS");
    expect(textoDe("Civil 3D")).toContain("PLINE");
    expect(textoDe("Templates e Materiais")).toContain("IPPUC");
  });
});
