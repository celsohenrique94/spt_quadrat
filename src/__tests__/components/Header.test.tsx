import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Header } from "@/components/Header";
import { sairDoLogin } from "@/__tests__/loginSimulado";

function renderizarHeader() {
  render(<Header menuAberto={false} rotaAdminAtiva={false} aoAlternarMenu={() => {}} aoNavegar={() => {}} />);
}

describe("Header — login", () => {
  it("quem não entrou vê só o botão Login, que leva à página de entrar", () => {
    sairDoLogin();

    renderizarHeader();

    expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute("href", "/entrar");
    expect(screen.queryByRole("link", { name: "Painel Admin" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Perfil" })).not.toBeInTheDocument();
  });

  it("quem entrou vê o Painel Admin e o botão de perfil, sem o Login", () => {
    renderizarHeader();

    expect(screen.getByRole("link", { name: "Painel Admin" })).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("button", { name: "Perfil" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
  });
});
