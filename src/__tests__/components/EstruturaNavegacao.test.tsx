import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EstruturaNavegacao } from "@/components/EstruturaNavegacao";

const simularUsePathname = vi.fn<() => string>();

vi.mock("next/navigation", () => ({
  usePathname: () => simularUsePathname(),
}));

describe("EstruturaNavegacao", () => {
  beforeEach(() => {
    simularUsePathname.mockReturnValue("/");
  });

  it("nos manuais marca apenas a subrota ativa, sem marcar as raízes de correspondência exata", () => {
    simularUsePathname.mockReturnValue("/manual-campo/equipamentos");

    render(<EstruturaNavegacao>conteúdo</EstruturaNavegacao>);

    expect(
      screen.getByRole("link", { name: "Equipamentos e Procedimentos" })
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "Códigos e Elementos" })
    ).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Início" })).not.toHaveAttribute(
      "aria-current"
    );
    expect(
      screen.queryByRole("link", { name: "Visão Geral" })
    ).not.toBeInTheDocument();
  });

  it("no admin troca para os grupos do painel e marca o botão Painel Admin", () => {
    simularUsePathname.mockReturnValue("/admin/tutoriais");

    render(<EstruturaNavegacao>conteúdo</EstruturaNavegacao>);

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

    render(<EstruturaNavegacao>conteúdo</EstruturaNavegacao>);

    expect(screen.getByRole("link", { name: "Categorias de tutorial" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "Tutoriais" })).not.toHaveAttribute("aria-current");
  });

  it("abre a gaveta pelo botão e fecha ao escolher um link ou pressionar Escape", async () => {
    const usuario = userEvent.setup();
    render(<EstruturaNavegacao>conteúdo</EstruturaNavegacao>);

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
