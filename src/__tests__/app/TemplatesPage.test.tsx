import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import TemplatesPage from "@/app/manual-desenho/templates/page";

describe("TemplatesPage", () => {
  it("combina busca e filtros, e mostra o estado vazio quando nada corresponde", async () => {
    const usuario = userEvent.setup();
    render(<TemplatesPage />);

    expect(screen.getByText("2 materiais")).toBeInTheDocument();

    await usuario.selectOptions(screen.getByLabelText("Contrato"), "PMC");
    expect(screen.getByText("1 material")).toBeInTheDocument();
    expect(screen.getByText("Template Levantamento Cadastral")).toBeInTheDocument();

    await usuario.type(screen.getByRole("searchbox", { name: "Buscar material" }), "planialtimetria");
    expect(
      screen.getByText("Nenhum material encontrado com esses filtros.")
    ).toBeInTheDocument();
  });
});
