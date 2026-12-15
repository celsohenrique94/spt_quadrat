import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { use } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EstruturaNavegacao } from "@/components/EstruturaNavegacao";
import { LISTA_TABELAS_OPCOES } from "@/lib/listaTabelasOpcoes";

const simularUsePathname = vi.fn<() => string>();

vi.mock("next/navigation", () => ({
  usePathname: () => simularUsePathname(),
}));

const SOFTWARES = [
  { nome: "Civil 3D", slug: "civil-3d", caminho: "/softwares/civil-3d" },
  { nome: "QGIS", slug: "qgis", caminho: "/softwares/qgis" },
];

// Uma promessa que nunca termina: imita o endereço que ainda não chegou (a página em pré-carregamento).
const ENDERECO_PENDENTE = new Promise<string>(() => {});

function linksDoGrupo(titulo: string) {
  const tituloGrupo = screen.getByText(titulo, { selector: "span" });
  return within(tituloGrupo.parentElement as HTMLElement)
    .getAllByRole("link")
    .map((link) => link.textContent);
}

describe("EstruturaNavegacao", () => {
  beforeEach(() => {
    simularUsePathname.mockReturnValue("/");
  });

  it("nos manuais marca apenas a subrota ativa, sem marcar as raízes de correspondência exata", () => {
    simularUsePathname.mockReturnValue("/manual-campo/equipamentos");

    render(<EstruturaNavegacao softwares={SOFTWARES}>conteúdo</EstruturaNavegacao>);

    expect(
      screen.getByRole("link", { name: "Equipamentos e Procedimentos" })
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "Códigos e Elementos" })
    ).not.toHaveAttribute("aria-current");
    expect(
      within(screen.getByRole("navigation", { name: "Navegação principal" })).getByRole("link", { name: "Início" })
    ).not.toHaveAttribute(
      "aria-current"
    );
    expect(
      screen.queryByRole("link", { name: "Visão Geral" })
    ).not.toBeInTheDocument();
  });

  it("no admin troca para os grupos do painel e marca o botão Painel Admin", () => {
    simularUsePathname.mockReturnValue("/admin/tutoriais");

    render(<EstruturaNavegacao softwares={SOFTWARES}>conteúdo</EstruturaNavegacao>);

    expect(screen.getByRole("link", { name: "Tutoriais" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "Visão Geral" })).not.toHaveAttribute(
      "aria-current"
    );
    expect(screen.getByRole("link", { name: "Painel Admin" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(
      screen.queryByRole("link", { name: "Códigos e Elementos" })
    ).not.toBeInTheDocument();
  });

  it("nas páginas internas de uma tabela de opções marca a tabela na barra lateral", () => {
    simularUsePathname.mockReturnValue("/admin/opcoes/categorias-tutorial/editar");

    render(<EstruturaNavegacao softwares={SOFTWARES}>conteúdo</EstruturaNavegacao>);

    expect(screen.getByRole("link", { name: "Categorias de tutorial" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "Tutoriais" })).not.toHaveAttribute("aria-current");
  });

  it("no admin agrupa cada cadastro com as opções que ele usa", () => {
    simularUsePathname.mockReturnValue("/admin");

    render(<EstruturaNavegacao softwares={SOFTWARES}>conteúdo</EstruturaNavegacao>);

    expect(linksDoGrupo("Geral")).toEqual(["Visão Geral"]);
    expect(linksDoGrupo("Elementos")).toEqual(["Elementos", "Tipos de elemento", "Categorias de elemento"]);
    expect(linksDoGrupo("Procedimentos")).toEqual(["Procedimentos"]);
    expect(linksDoGrupo("Tutoriais")).toEqual(["Tutoriais", "Softwares", "Categorias de tutorial"]);
    expect(linksDoGrupo("Templates")).toEqual(["Templates", "Contratos", "Atividades", "Tipos de arquivo"]);
    expect(linksDoGrupo("Ordens de serviço")).toEqual(["Ordens de serviço", "Tipos de serviço"]);
    expect(linksDoGrupo("Equipamentos")).toEqual(["Categorias de equipamento", "Equipamentos"]);
  });

  it("no admin mostra cada tabela de opções uma vez só, com o endereço dela", () => {
    simularUsePathname.mockReturnValue("/admin");

    render(<EstruturaNavegacao softwares={SOFTWARES}>conteúdo</EstruturaNavegacao>);

    for (const { chave, titulo } of LISTA_TABELAS_OPCOES) {
      const links = screen.getAllByRole("link", { name: titulo });
      expect(links).toHaveLength(1);
      expect(links[0]).toHaveAttribute("href", `/admin/opcoes/${chave}`);
    }
  });

  it("cada software cadastrado tem o seu link no grupo Softwares, fora do Manual de Desenho", () => {
    simularUsePathname.mockReturnValue("/softwares/qgis");

    render(<EstruturaNavegacao softwares={SOFTWARES}>conteúdo</EstruturaNavegacao>);

    expect(linksDoGrupo("Softwares")).toEqual(["Civil 3D", "QGIS"]);
    expect(linksDoGrupo("Manual de Desenho")).toEqual(["Procedimentos de Desenho", "Templates e Materiais"]);
    expect(screen.getByRole("link", { name: "QGIS" })).toHaveAttribute("href", "/softwares/qgis");
    expect(screen.getByRole("link", { name: "QGIS" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Civil 3D" })).not.toHaveAttribute("aria-current");
  });

  it("sem software cadastrado o grupo Softwares não aparece", () => {
    render(<EstruturaNavegacao softwares={[]}>conteúdo</EstruturaNavegacao>);

    expect(screen.queryByText("Softwares", { selector: "span" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Procedimentos de Desenho" })).toBeInTheDocument();
  });

  it("enquanto o endereço não chega, mostra os grupos do site sem item marcado", () => {
    simularUsePathname.mockImplementation(() => use(ENDERECO_PENDENTE));

    render(<EstruturaNavegacao softwares={SOFTWARES}>conteúdo</EstruturaNavegacao>);

    expect(screen.getByRole("link", { name: "QGIS" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Painel Admin" })).not.toHaveAttribute("aria-current");
    expect(document.querySelector("[aria-current]")).toBeNull();
  });

  it("abre a gaveta pelo botão e fecha ao escolher um link ou pressionar Escape", async () => {
    const usuario = userEvent.setup();
    render(<EstruturaNavegacao softwares={SOFTWARES}>conteúdo</EstruturaNavegacao>);

    const botaoMenu = screen.getByRole("button", { name: "Abrir menu de navegação" });

    await usuario.click(botaoMenu);
    expect(botaoMenu).toHaveAttribute("aria-expanded", "true");
    expect(botaoMenu).toHaveAccessibleName("Fechar menu de navegação");

    await usuario.click(screen.getByRole("link", { name: "Civil 3D" }));
    expect(botaoMenu).toHaveAttribute("aria-expanded", "false");

    await usuario.click(botaoMenu);
    await usuario.keyboard("{Escape}");
    expect(botaoMenu).toHaveAttribute("aria-expanded", "false");
  });
});
