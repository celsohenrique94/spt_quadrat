import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { BotaoTema } from "@/components/BotaoTema";
import { CHAVE_TEMA } from "@/lib/tema";

const raiz = document.documentElement;

describe("BotaoTema", () => {
  beforeEach(() => {
    localStorage.clear();
    raiz.removeAttribute("data-tema");
  });

  it("começa no claro e alterna entre escuro e claro salvando a escolha", async () => {
    const usuario = userEvent.setup();
    render(<BotaoTema />);
    const botao = screen.getByRole("button", { name: "Alternar entre modo claro e escuro" });

    expect(raiz).not.toHaveAttribute("data-tema", "escuro");

    await usuario.click(botao);
    expect(raiz).toHaveAttribute("data-tema", "escuro");
    expect(localStorage.getItem(CHAVE_TEMA)).toBe("escuro");

    await usuario.click(botao);
    expect(raiz).toHaveAttribute("data-tema", "claro");
    expect(localStorage.getItem(CHAVE_TEMA)).toBe("claro");
  });

  it("reaplica o tema escuro salvo ao montar", () => {
    localStorage.setItem(CHAVE_TEMA, "escuro");

    render(<BotaoTema />);

    expect(raiz).toHaveAttribute("data-tema", "escuro");
  });
});
