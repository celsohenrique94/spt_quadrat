import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { definirEndereco, useSearchParamsSimulado } from "@/__tests__/enderecoSimulado";
import { BuscaGeral } from "@/components/BuscaGeral";
import type { ResultadoBusca } from "@/lib/buscaGeral";

vi.mock("next/navigation", () => ({ useSearchParams: useSearchParamsSimulado }));

const RESULTADOS: ResultadoBusca[] = [
  {
    chave: "elemento-poste-de-concreto",
    secao: "Códigos e Elementos",
    etiqueta: "PST C",
    nome: "Poste de Concreto",
    complemento: "Ponto",
    textoBusca: "PST C Poste de Concreto Postes",
    caminho: "/manual-campo?item=poste-de-concreto",
  },
  {
    chave: "desenho-poste-de-concreto",
    secao: "Procedimentos de Desenho",
    etiqueta: "PST C",
    nome: "Poste de Concreto",
    textoBusca: "PST C Poste de Concreto",
    caminho: "/manual-desenho/procedimentos?item=poste-de-concreto",
  },
  {
    chave: "tutorial-civil-3d-superficie",
    secao: "Civil 3D",
    etiqueta: "SUP",
    nome: "Criar Superfície",
    complemento: "Superfícies",
    textoBusca: "SUP Criar Superfície Superfícies",
    caminho: "/softwares/civil-3d?item=criar-superficie",
  },
];

const termoNoEndereco = () => new URLSearchParams(window.location.search).get("termo");

describe("BuscaGeral", () => {
  beforeEach(() => {
    definirEndereco("/busca");
  });

  it("sem termo, só orienta o que dá para procurar", () => {
    render(<BuscaGeral resultados={RESULTADOS} />);

    expect(screen.getByText(/Procure por código, nome, equipamento/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("acha cada palavra em qualquer ordem, sem acento, e agrupa por seção com o link do item", async () => {
    const usuario = userEvent.setup();
    render(<BuscaGeral resultados={RESULTADOS} />);

    await usuario.type(screen.getByRole("searchbox", { name: "Buscar em todo o SPT" }), "CONCRETO poste");

    expect(screen.getByText("2 resultados")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Códigos e Elementos (1)" })).toBeInTheDocument();
    expect(within(screen.getByRole("list", { name: "Códigos e Elementos" })).getByRole("link")).toHaveAttribute(
      "href",
      "/manual-campo?item=poste-de-concreto",
    );
    expect(within(screen.getByRole("list", { name: "Procedimentos de Desenho" })).getByRole("link")).toHaveAttribute(
      "href",
      "/manual-desenho/procedimentos?item=poste-de-concreto",
    );
    expect(screen.queryByRole("heading", { name: /Civil 3D/ })).not.toBeInTheDocument();

    await usuario.clear(screen.getByRole("searchbox"));
    await usuario.type(screen.getByRole("searchbox"), "superficie");
    expect(screen.getByRole("link", { name: /Criar Superfície/ })).toHaveAttribute("href", "/softwares/civil-3d?item=criar-superficie");
  });

  it("o termo vai para o endereço sem entrar no histórico, e volta preenchido ao abrir o endereço", async () => {
    const usuario = userEvent.setup();
    const { unmount } = render(<BuscaGeral resultados={RESULTADOS} />);
    const tamanhoHistorico = window.history.length;

    await usuario.type(screen.getByRole("searchbox"), "poste");
    expect(termoNoEndereco()).toBe("poste");
    expect(window.history.length).toBe(tamanhoHistorico);

    await usuario.clear(screen.getByRole("searchbox"));
    expect(termoNoEndereco()).toBeNull();

    unmount();
    definirEndereco("/busca?termo=sup");
    render(<BuscaGeral resultados={RESULTADOS} />);
    expect(screen.getByRole("searchbox")).toHaveValue("sup");
    expect(screen.getByText("1 resultado")).toBeInTheDocument();
  });

  it("avisa quando nada é encontrado", async () => {
    const usuario = userEvent.setup();
    render(<BuscaGeral resultados={RESULTADOS} />);

    await usuario.type(screen.getByRole("searchbox"), "xyz");

    expect(screen.getByText("Nenhum resultado para “xyz”.")).toBeInTheDocument();
  });

  it("um item só aparece se tiver todas as palavras, não só uma delas", async () => {
    const usuario = userEvent.setup();
    render(<BuscaGeral resultados={RESULTADOS} />);

    await usuario.type(screen.getByRole("searchbox"), "poste superficie");

    expect(screen.getByText("Nenhum resultado para “poste superficie”.")).toBeInTheDocument();
  });
});
