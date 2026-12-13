import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ConsultaReferencia, type ItemReferencia } from "@/components/ConsultaReferencia";

const ITENS_TESTE: ItemReferencia[] = [
  {
    identificador: "PST QD",
    nome: "Poste Quadrado",
    textoBusca: "PST QD Poste Quadrado Postes",
    detalhe: <p>Detalhe do poste</p>,
  },
  {
    identificador: "MF I",
    nome: "Meio-Fio Inferior",
    textoBusca: "MF I Meio-Fio Inferior Viário",
    detalhe: <p>Detalhe do meio-fio</p>,
  },
  {
    identificador: "PTO BUS",
    nome: "Ponto de Ônibus",
    textoBusca: "PTO BUS Ponto de Ônibus Mobiliário Urbano",
    detalhe: <p>Detalhe do ponto de ônibus</p>,
  },
];

function renderizarConsulta() {
  render(
    <ConsultaReferencia
      idBusca="busca-teste"
      rotuloBusca="Buscar código"
      exemploBusca="Ex.: PST QD"
      itens={ITENS_TESTE}
    />
  );

  return {
    campoBusca: screen.getByRole("searchbox", { name: "Buscar código" }),
    obterResultados: () =>
      within(screen.getByRole("list", { name: "Resultados" })).getAllByRole("button"),
  };
}

describe("ConsultaReferencia", () => {
  it("filtra ignorando acentos e maiúsculas e exibe o detalhe do resultado", async () => {
    const usuario = userEvent.setup();
    const { campoBusca, obterResultados } = renderizarConsulta();

    await usuario.type(campoBusca, "ONIBUS");

    expect(obterResultados()).toHaveLength(1);
    expect(screen.getByText("1 resultado")).toBeInTheDocument();
    expect(screen.getByText("Detalhe do ponto de ônibus")).toBeInTheDocument();
  });

  it("troca o detalhe e o item marcado ao selecionar outro resultado", async () => {
    const usuario = userEvent.setup();
    renderizarConsulta();

    expect(screen.getByText("Detalhe do poste")).toBeInTheDocument();

    const botaoMeioFio = screen.getByRole("button", { name: /Meio-Fio Inferior/ });
    await usuario.click(botaoMeioFio);

    expect(botaoMeioFio).toHaveAttribute("aria-current", "true");
    expect(screen.getByText("Detalhe do meio-fio")).toBeInTheDocument();
    expect(screen.queryByText("Detalhe do poste")).not.toBeInTheDocument();
  });

  it("exibe o primeiro resultado restante quando a busca remove o item selecionado", async () => {
    const usuario = userEvent.setup();
    const { campoBusca } = renderizarConsulta();

    await usuario.click(screen.getByRole("button", { name: /Poste Quadrado/ }));
    await usuario.type(campoBusca, "viario");

    expect(screen.getByText("Detalhe do meio-fio")).toBeInTheDocument();
  });

  it("mostra o estado vazio e restaura a lista ao limpar a busca", async () => {
    const usuario = userEvent.setup();
    const { campoBusca, obterResultados } = renderizarConsulta();

    await usuario.type(campoBusca, "inexistente");

    expect(screen.getByText("Nenhum resultado para “inexistente”.")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Resultados" })).not.toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Limpar busca" }));

    expect(campoBusca).toHaveValue("");
    expect(obterResultados()).toHaveLength(3);
  });
});
