import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { isValidElement, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { definirEndereco, useSearchParamsSimulado } from "@/__tests__/enderecoSimulado";
import ManualCampoPage, { generateMetadata as gerarMetadadosElementos } from "@/app/manual-campo/page";
import EquipamentosCampoPage, { generateMetadata as gerarMetadadosEquipamentos } from "@/app/manual-campo/equipamentos/page";
import ProcedimentosDesenhoPage, {
  generateMetadata as gerarMetadadosDesenho,
} from "@/app/manual-desenho/procedimentos/page";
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
vi.mock("next/navigation", async (importarOriginal) => ({
  ...(await importarOriginal<typeof import("next/navigation")>()),
  useSearchParams: useSearchParamsSimulado,
}));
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
    definirEndereco("/");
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
    leiturasSimuladas.listarTutoriaisConsulta.mockResolvedValue([
      { slug: "criar-camada", titulo: "Criar camada", descricao: "Como criar uma camada nova." },
    ]);
    const metadadosDe = (slug: string, item?: string) =>
      gerarMetadadosSoftware({
        params: Promise.resolve({ software: slug }),
        searchParams: Promise.resolve(item ? { item } : {}),
      } as PageProps<"/softwares/[software]">);

    await expect(metadadosDe("qgis")).resolves.toEqual({
      title: "QGIS",
      description: "Comandos, tutoriais e passo a passo do QGIS.",
    });
    // Com um tutorial no endereço, a prévia é a dele; um tutorial que não existe fica com a do software.
    await expect(metadadosDe("qgis", "criar-camada")).resolves.toEqual({
      title: "Criar camada",
      description: "Como criar uma camada nova.",
    });
    await expect(metadadosDe("qgis", "nao-existe")).resolves.toMatchObject({ title: "QGIS" });
    // Software que não existe fica com o título padrão do site.
    await expect(metadadosDe("nao-existe")).resolves.toEqual({});
  });

  it("Códigos e Elementos e Procedimentos de Desenho: a prévia do link com ?item= é a do elemento", async () => {
    leiturasSimuladas.listarElementosConsulta.mockResolvedValue([
      { slug: "poste-quadrado", nome: "Poste Quadrado", descricao: "Coletar no centro da base." },
      { slug: "arvore", nome: "Árvore", descricao: null },
    ]);
    leiturasSimuladas.listarRepresentacoesConsulta.mockResolvedValue([
      { slug: "poste-quadrado", nome: "Poste Quadrado", descricao: "Bloco PST na layer POSTE." },
    ]);
    const comItem = (item?: string) => ({ searchParams: Promise.resolve(item ? { item } : {}) }) as never;

    await expect(gerarMetadadosElementos(comItem("poste-quadrado"))).resolves.toEqual({
      title: "Poste Quadrado",
      description: "Coletar no centro da base.",
    });
    // Sem descrição, fica a da página; sem item (ou com um que não existe), a prévia é a da página.
    await expect(gerarMetadadosElementos(comItem("arvore"))).resolves.toMatchObject({
      title: "Árvore",
      description: "Abreviações, orientações e referências visuais para cadastrar cada elemento em campo.",
    });
    await expect(gerarMetadadosElementos(comItem("nao-existe"))).resolves.toMatchObject({ title: "Códigos e Elementos" });
    await expect(gerarMetadadosElementos(comItem())).resolves.toMatchObject({ title: "Códigos e Elementos" });

    await expect(gerarMetadadosDesenho(comItem("poste-quadrado"))).resolves.toEqual({
      title: "Poste Quadrado",
      description: "Bloco PST na layer POSTE.",
    });
  });

  it("Equipamentos: a prévia mostra o procedimento com o equipamento, ou só o equipamento", async () => {
    leiturasSimuladas.listarEquipamentosConsulta.mockResolvedValue([
      {
        nome: "GNSS",
        equipamentos: [
          { slug: "i93", nome: "i93", procedimentos: [{ slug: "ntrip", titulo: "NTRIP", descricao: "Ligar o NTRIP." }] },
        ],
      },
    ]);
    const comParametros = (parametros: Record<string, string>) =>
      ({ searchParams: Promise.resolve(parametros) }) as never;

    await expect(gerarMetadadosEquipamentos(comParametros({ equipamento: "i93", item: "ntrip" }))).resolves.toEqual({
      title: "NTRIP (i93)",
      description: "Ligar o NTRIP.",
    });
    await expect(gerarMetadadosEquipamentos(comParametros({ equipamento: "i93" }))).resolves.toMatchObject({ title: "i93" });
    // O procedimento só vale junto com o equipamento dele.
    await expect(gerarMetadadosEquipamentos(comParametros({ item: "ntrip" }))).resolves.toMatchObject({
      title: "Equipamentos e Procedimentos",
    });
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
        slug: "poste-quadrado",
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
