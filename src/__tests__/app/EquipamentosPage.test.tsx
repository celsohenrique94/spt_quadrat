import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import EquipamentosCampoPage from "@/app/manual-campo/equipamentos/page";

describe("EquipamentosCampoPage", () => {
  it("ao trocar de categoria volta para o primeiro equipamento dela e mostra só os procedimentos dele", async () => {
    const usuario = userEvent.setup();
    render(<EquipamentosCampoPage />);

    await usuario.click(screen.getByRole("button", { name: "GNSS" }));
    expect(screen.getByRole("button", { name: "i73" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: /Base e Rover/ })).not.toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "i93" }));
    expect(screen.getByRole("button", { name: /Base e Rover/ })).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Estação Total" }));
    expect(
      screen.getByRole("button", { name: "Estação Total (exemplo)" })
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: "i93" })).not.toBeInTheDocument();
  });
});
