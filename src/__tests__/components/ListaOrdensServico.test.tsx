import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ListaOrdensServico } from "@/components/ListaOrdensServico";
import type { OrdemServicoResumo } from "@/lib/leiturasOrdensServico";

const ORDENS: OrdemServicoResumo[] = [
  {
    numero: 112,
    situacao: "EM_ANDAMENTO",
    dataInicio: "2026-12-14",
    tipoServico: "Georreferenciamento",
    cliente: { nome: "João da Silva", cpfCnpj: "52998224725" },
  },
  {
    numero: 12,
    situacao: "CONCLUIDA",
    dataInicio: "2026-11-02",
    tipoServico: "Locação De Obras",
    cliente: { nome: "Construtora Alfa", cpfCnpj: "11222333000181" },
  },
  {
    numero: 7,
    situacao: "CANCELADA",
    dataInicio: "2026-10-01",
    tipoServico: "Georreferenciamento",
    cliente: { nome: "João da Silva", cpfCnpj: "52998224725" },
  },
];

function numerosNaTela() {
  return screen.queryAllByRole("link", { name: /Abrir a OS/ }).map((link) => link.getAttribute("href"));
}

describe("ListaOrdensServico", () => {
  it("sem nenhuma OS mostra o aviso", () => {
    render(<ListaOrdensServico ordens={[]} />);
    expect(screen.getByText("Nenhuma OS registrada ainda.")).toBeInTheDocument();
  });

  it("mostra o cliente com CPF/CNPJ formatado, a data de início e o link para abrir cada OS", () => {
    render(<ListaOrdensServico ordens={ORDENS} />);

    const linha = screen.getByRole("link", { name: "Abrir a OS nº 12" }).closest("tr")!;
    expect(within(linha).getByText("Construtora Alfa")).toBeInTheDocument();
    expect(within(linha).getByText("11.222.333/0001-81")).toBeInTheDocument();
    expect(within(linha).getByText("02/11/2026")).toBeInTheDocument();
    expect(within(linha).getByText("Concluída")).toBeInTheDocument();
    expect(numerosNaTela()).toEqual(["/admin/ordens-servico/112", "/admin/ordens-servico/12", "/admin/ordens-servico/7"]);
  });

  it("filtra por número, por CPF/CNPJ (com ou sem pontuação) e por situação", async () => {
    const usuario = userEvent.setup();
    render(<ListaOrdensServico ordens={ORDENS} />);

    await usuario.type(screen.getByLabelText("Número da OS"), "12");
    expect(numerosNaTela()).toEqual(["/admin/ordens-servico/112", "/admin/ordens-servico/12"]);
    await usuario.clear(screen.getByLabelText("Número da OS"));

    await usuario.type(screen.getByLabelText("CPF ou CNPJ do cliente"), "529.982");
    expect(numerosNaTela()).toEqual(["/admin/ordens-servico/112", "/admin/ordens-servico/7"]);

    await usuario.selectOptions(screen.getByLabelText("Situação"), "Cancelada");
    expect(numerosNaTela()).toEqual(["/admin/ordens-servico/7"]);
    expect(screen.getByText("1 OS")).toBeInTheDocument();

    await usuario.selectOptions(screen.getByLabelText("Situação"), "Concluída");
    expect(screen.getByText("Nenhuma OS encontrada com esses filtros.")).toBeInTheDocument();
  });
});
