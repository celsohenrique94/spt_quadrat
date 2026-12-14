import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ManualCampoPage from "@/app/manual-campo/page";
import EquipamentosCampoPage from "@/app/manual-campo/equipamentos/page";
import ClickUpPage from "@/app/manual-desenho/clickup/page";
import ManualDesenhoPage from "@/app/manual-desenho/page";
import ProcedimentosDesenhoPage from "@/app/manual-desenho/procedimentos/page";
import TemplatesPage from "@/app/manual-desenho/templates/page";

const { leiturasSimuladas } = vi.hoisted(() => ({
  leiturasSimuladas: {
    listarElementosConsulta: vi.fn(),
    listarRepresentacoesConsulta: vi.fn(),
    listarTutoriaisConsulta: vi.fn(),
    listarEquipamentosConsulta: vi.fn(),
    listarTemplatesConsulta: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/consulta", async (importarOriginal) => ({
  ...(await importarOriginal<typeof import("@/lib/consulta")>()),
  ...leiturasSimuladas,
}));

// As páginas são componentes de servidor assíncronos: renderiza o que elas devolvem.
async function renderizarPagina(pagina: () => Promise<ReactNode>) {
  render(await pagina());
}

describe("páginas de consulta", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const leitura of Object.values(leiturasSimuladas)) leitura.mockResolvedValue([]);
  });

  it.each([
    ["Códigos e Elementos", ManualCampoPage, "Nenhum elemento cadastrado ainda."],
    ["Equipamentos e Procedimentos", EquipamentosCampoPage, "Nenhum procedimento cadastrado ainda."],
    ["Civil 3D", ManualDesenhoPage, "Nenhum tutorial cadastrado ainda."],
    ["ClickUp", ClickUpPage, "Nenhum tutorial cadastrado ainda."],
    ["Procedimentos de Desenho", ProcedimentosDesenhoPage, "Nenhum procedimento de desenho cadastrado ainda."],
    ["Templates e Materiais", TemplatesPage, "Nenhum material cadastrado ainda."],
  ])("%s com o banco vazio mostra um aviso em vez de quebrar", async (_titulo, pagina, aviso) => {
    await renderizarPagina(pagina);

    expect(screen.getByText(aviso)).toBeInTheDocument();
  });

  it("Civil 3D e ClickUp pedem os tutoriais do software de cada página", async () => {
    await renderizarPagina(ManualDesenhoPage);
    await renderizarPagina(ClickUpPage);

    expect(leiturasSimuladas.listarTutoriaisConsulta.mock.calls).toEqual([["civil-3d"], ["clickup"]]);
  });

  it("Códigos e Elementos mostra o elemento do banco com a foto e o vídeo", async () => {
    leiturasSimuladas.listarElementosConsulta.mockResolvedValue([
      {
        id: 1,
        codigo: "PST QD",
        nome: "Poste Quadrado",
        descricao: "Coletar no centro da base.",
        linkFoto: "https://x.dev/poste.jpg",
        linkVideo: "https://youtu.be/dQw4w9WgXcQ",
        observacao: null,
        tipoElemento: { nome: "Ponto" },
        categoriaElemento: { nome: "Postes" },
      },
    ]);

    await renderizarPagina(ManualCampoPage);

    expect(screen.getByRole("heading", { name: "Poste Quadrado" })).toBeInTheDocument();
    expect(screen.getByText("Coletar no centro da base.")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Foto de referência" })).toHaveAttribute("src", "https://x.dev/poste.jpg");
    expect(screen.getByRole("button", { name: "Assistir: Vídeo explicativo" })).toBeInTheDocument();
  });
});
