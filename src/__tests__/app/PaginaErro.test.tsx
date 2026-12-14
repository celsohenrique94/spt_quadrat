import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ErroPagina from "@/app/error";

describe("tela de erro de página", () => {
  it("mostra um aviso sem o detalhe técnico do erro", () => {
    render(<ErroPagina error={new Error("connect ECONNREFUSED 10.0.0.1:5432")} retry={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Não foi possível carregar esta página" })).toBeInTheDocument();
    expect(screen.queryByText(/ECONNREFUSED/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para o início" })).toHaveAttribute("href", "/");
  });

  it("tenta carregar a página de novo ao clicar no botão", async () => {
    const usuario = userEvent.setup();
    const retry = vi.fn();
    render(<ErroPagina error={new Error("falha")} retry={retry} />);

    await usuario.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(retry).toHaveBeenCalledOnce();
  });
});
