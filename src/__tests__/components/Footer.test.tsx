import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Footer } from "@/components/Footer";

describe("Footer", () => {
  it("abre o formulário de aviso em outra aba, pelo link de quem responde", () => {
    render(<Footer />);

    const link = screen.getByRole("link", { name: "Avise aqui" });
    // O link de edição do formulário termina em /edit e não abre para a equipe.
    expect(link).toHaveAttribute("href", expect.stringMatching(/^https:\/\/docs\.google\.com\/forms\/d\/e\/.+\/viewform$/));
    expect(link).toHaveAttribute("target", "_blank");
  });
});
