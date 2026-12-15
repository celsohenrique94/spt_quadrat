import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { definirEndereco, restaurarTela, simularCelular, useSearchParamsSimulado } from "@/__tests__/enderecoSimulado";
import { ConsultaReferencia, type ItemReferencia } from "@/components/ConsultaReferencia";

vi.mock("next/navigation", () => ({ useSearchParams: useSearchParamsSimulado }));

const ITENS_TESTE: ItemReferencia[] = [
  {
    identificador: "poste-quadrado",
    nome: "Poste Quadrado",
    textoBusca: "PST QD Poste Quadrado Postes",
    detalhe: <p>Detalhe do poste</p>,
  },
  {
    identificador: "meio-fio-inferior",
    nome: "Meio-Fio Inferior",
    textoBusca: "MF I Meio-Fio Inferior Viário",
    detalhe: <p>Detalhe do meio-fio</p>,
  },
  {
    identificador: "ponto-de-onibus",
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

const itemNoEndereco = () => new URLSearchParams(window.location.search).get("item");
const detalhe = () => screen.getByRole("article");
const lista = () => screen.getByRole("list", { name: "Resultados" });

describe("ConsultaReferencia", () => {
  beforeEach(() => {
    definirEndereco("/manual-campo");
  });

  afterEach(() => {
    restaurarTela();
  });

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

  describe("item no endereço", () => {
    it("no computador, escolher um item põe o slug no endereço sem criar entrada no histórico", async () => {
      const usuario = userEvent.setup();
      renderizarConsulta();
      const tamanhoHistorico = window.history.length;

      await usuario.click(screen.getByRole("button", { name: /Meio-Fio Inferior/ }));

      expect(itemNoEndereco()).toBe("meio-fio-inferior");
      expect(window.history.length).toBe(tamanhoHistorico);
      expect(screen.getByText("Detalhe do meio-fio")).toBeInTheDocument();
    });

    it("o link com um item abre direto nele; no celular, já com o detalhe aberto", () => {
      simularCelular();
      definirEndereco("/manual-campo?item=ponto-de-onibus");
      renderizarConsulta();

      expect(screen.getByRole("button", { name: /Ponto de Ônibus/ })).toHaveAttribute("aria-current", "true");
      expect(screen.getByText("Detalhe do ponto de ônibus")).toBeInTheDocument();
      // No celular, lista e detalhe se revezam pela classe max-md:hidden.
      expect(detalhe()).not.toHaveClass("max-md:hidden");
      expect(lista()).toHaveClass("max-md:hidden");
    });

    it("sem item no endereço, ou com um que não existe, mostra o primeiro no computador e a lista no celular", () => {
      simularCelular();
      definirEndereco("/manual-campo?item=nao-existe");
      renderizarConsulta();

      expect(screen.getByText("Detalhe do poste")).toBeInTheDocument();
      expect(lista()).not.toHaveClass("max-md:hidden");
      expect(detalhe()).toHaveClass("max-md:hidden");
    });

    it("no celular, abrir um item entra no histórico, e o Voltar (do aparelho ou da tela) retorna à lista", async () => {
      simularCelular();
      const usuario = userEvent.setup();
      renderizarConsulta();
      const tamanhoHistorico = window.history.length;

      await usuario.click(screen.getByRole("button", { name: /Meio-Fio Inferior/ }));
      expect(itemNoEndereco()).toBe("meio-fio-inferior");
      expect(window.history.length).toBe(tamanhoHistorico + 1);
      expect(detalhe()).not.toHaveClass("max-md:hidden");

      // Voltar do aparelho.
      window.history.back();
      await waitFor(() => expect(itemNoEndereco()).toBeNull());
      expect(lista()).not.toHaveClass("max-md:hidden");

      // "Voltar à lista" da tela também volta no histórico.
      await usuario.click(screen.getByRole("button", { name: /Ponto de Ônibus/ }));
      await usuario.click(screen.getByRole("button", { name: "Voltar à lista" }));
      await waitFor(() => expect(itemNoEndereco()).toBeNull());
      expect(lista()).not.toHaveClass("max-md:hidden");
    });

    it("no celular, vindo por um link, Voltar à lista só tira o item do endereço, sem sair da página", async () => {
      simularCelular();
      definirEndereco("/manual-campo?item=ponto-de-onibus");
      const usuario = userEvent.setup();
      renderizarConsulta();
      const tamanhoHistorico = window.history.length;

      await usuario.click(screen.getByRole("button", { name: "Voltar à lista" }));

      expect(itemNoEndereco()).toBeNull();
      expect(window.location.pathname).toBe("/manual-campo");
      expect(window.history.length).toBe(tamanhoHistorico);
      expect(lista()).not.toHaveClass("max-md:hidden");
    });
  });
});
