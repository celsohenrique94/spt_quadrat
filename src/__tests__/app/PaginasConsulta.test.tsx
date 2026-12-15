import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { isValidElement, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ManualCampoPage from "@/app/manual-campo/page";
import EquipamentosCampoPage from "@/app/manual-campo/equipamentos/page";
import ProcedimentosDesenhoPage from "@/app/manual-desenho/procedimentos/page";
import TemplatesPage from "@/app/manual-desenho/templates/page";
import SoftwarePage, { generateMetadata as gerarMetadadosSoftware } from "@/app/softwares/[software]/page";

const { leiturasSimuladas } = vi.hoisted(() => ({
  leiturasSimuladas: {
    listarElementosConsulta: vi.fn(),
    listarRepresentacoesConsulta: vi.fn(),
    listarTutoriaisConsulta: vi.fn(),
    listarSoftwaresConsulta: vi.fn(),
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

// A página do software é um <Suspense> em volta de um componente assíncrono, que o React do navegador
// não sabe esperar: o teste chama esse componente direto, como o servidor faz.
async function renderizarPaginaSoftware(slug: string) {
  const suspense = SoftwarePage({ params: Promise.resolve({ software: slug }) } as PageProps<"/softwares/[software]">);
  const conteudo = suspense.props.children as ReactElement<object, (props: object) => Promise<ReactNode>>;
  if (!isValidElement(conteudo)) throw new Error("A página do software deveria ter o conteúdo dentro do Suspense.");
  render(await conteudo.type(conteudo.props));
}

const SOFTWARES = [
  { nome: "Civil 3D", slug: "civil-3d", caminho: "/softwares/civil-3d" },
  { nome: "QGIS", slug: "qgis", caminho: "/softwares/qgis" },
];

describe("páginas de consulta", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const leitura of Object.values(leiturasSimuladas)) leitura.mockResolvedValue([]);
  });

  it.each([
    ["Códigos e Elementos", ManualCampoPage, "Nenhum elemento cadastrado ainda."],
    ["Equipamentos e Procedimentos", EquipamentosCampoPage, "Nenhum procedimento cadastrado ainda."],
    ["Procedimentos de Desenho", ProcedimentosDesenhoPage, "Nenhum procedimento de desenho cadastrado ainda."],
    ["Templates e Materiais", TemplatesPage, "Nenhum material cadastrado ainda."],
  ])("%s com o banco vazio mostra um aviso em vez de quebrar", async (_titulo, pagina, aviso) => {
    await renderizarPagina(pagina);

    expect(screen.getByText(aviso)).toBeInTheDocument();
  });

  it("Software: pede os tutoriais do software do endereço e mostra o nome dele no título", async () => {
    leiturasSimuladas.listarSoftwaresConsulta.mockResolvedValue(SOFTWARES);

    await renderizarPaginaSoftware("qgis");

    expect(leiturasSimuladas.listarTutoriaisConsulta.mock.calls).toEqual([["qgis"]]);
    expect(screen.getByRole("heading", { level: 1, name: "QGIS" })).toBeInTheDocument();
    expect(screen.getByText("Comandos, tutoriais e passo a passo do QGIS.")).toBeInTheDocument();
    expect(screen.getByText("Nenhum tutorial cadastrado ainda.")).toBeInTheDocument();
  });

  it("Software: a prévia do link e a aba levam o nome do software do endereço", async () => {
    leiturasSimuladas.listarSoftwaresConsulta.mockResolvedValue(SOFTWARES);
    const metadadosDe = (slug: string) =>
      gerarMetadadosSoftware({ params: Promise.resolve({ software: slug }) } as PageProps<"/softwares/[software]">);

    await expect(metadadosDe("qgis")).resolves.toEqual({
      title: "QGIS",
      description: "Comandos, tutoriais e passo a passo do QGIS.",
    });
    // Software que não existe fica com o título padrão do site.
    await expect(metadadosDe("nao-existe")).resolves.toEqual({});
  });

  it("Software: endereço de um software que não está cadastrado vai para a página não encontrada", async () => {
    leiturasSimuladas.listarSoftwaresConsulta.mockResolvedValue(SOFTWARES);

    await expect(renderizarPaginaSoftware("clickup")).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(leiturasSimuladas.listarTutoriaisConsulta).not.toHaveBeenCalled();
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
