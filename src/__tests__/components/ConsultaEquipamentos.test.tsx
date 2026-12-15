import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { definirEndereco, useSearchParamsSimulado } from "@/__tests__/enderecoSimulado";
import { ConsultaEquipamentos } from "@/components/ConsultaEquipamentos";
import type { CategoriaEquipamentoConsulta } from "@/lib/consulta";
import { normalizarTexto } from "@/lib/normalizarTexto";

vi.mock("next/navigation", () => ({ useSearchParams: useSearchParamsSimulado }));

function procedimento(id: number, titulo: string) {
  return {
    id,
    titulo,
    slug: normalizarTexto(titulo).replaceAll(" ", "-"),
    descricao: `Como fazer: ${titulo}.`,
    software: null,
    versaoSoftware: null,
    passos: [{ descricao: "Ligar o aparelho.", linkFoto: null, linkVideo: null }],
    observacao: null,
  };
}

const CATEGORIAS: CategoriaEquipamentoConsulta[] = [
  {
    id: 2,
    nome: "Estação Total",
    equipamentos: [{ id: 21, nome: "TS 16", slug: "ts-16", procedimentos: [procedimento(5, "Estacionar")] }],
  },
  {
    id: 1,
    nome: "GNSS",
    equipamentos: [
      { id: 11, nome: "i73", slug: "i73", procedimentos: [procedimento(1, "Configuração NTRIP")] },
      { id: 12, nome: "i93", slug: "i93", procedimentos: [procedimento(2, "Base e Rover"), procedimento(3, "Configuração NTRIP")] },
    ],
  },
];

const parametro = (nome: string) => new URLSearchParams(window.location.search).get(nome);

describe("ConsultaEquipamentos", () => {
  beforeEach(() => {
    definirEndereco("/manual-campo/equipamentos");
  });

  it("ao trocar de categoria volta para o primeiro equipamento dela e mostra só os procedimentos dele", async () => {
    const usuario = userEvent.setup();
    render(<ConsultaEquipamentos categorias={CATEGORIAS} />);

    expect(screen.getByRole("button", { name: "TS 16" })).toHaveAttribute("aria-pressed", "true");

    await usuario.click(screen.getByRole("button", { name: "GNSS" }));
    expect(screen.getByRole("button", { name: "i73" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: /Base e Rover/ })).not.toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "i93" }));
    expect(screen.getByRole("button", { name: /Base e Rover/ })).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Estação Total" }));
    expect(screen.getByRole("button", { name: "TS 16" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: "i93" })).not.toBeInTheDocument();
  });

  it("o link com equipamento e procedimento abre a categoria, o equipamento e o procedimento certos", () => {
    definirEndereco("/manual-campo/equipamentos?equipamento=i93&item=base-e-rover");
    render(<ConsultaEquipamentos categorias={CATEGORIAS} />);

    expect(screen.getByRole("button", { name: "GNSS" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "i93" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Base e Rover/ })).toHaveAttribute("aria-current", "true");
  });

  it("trocar o equipamento põe ele no endereço e tira o procedimento do outro; tocar na categoria aberta não muda nada", async () => {
    definirEndereco("/manual-campo/equipamentos?equipamento=i93&item=base-e-rover");
    const usuario = userEvent.setup();
    render(<ConsultaEquipamentos categorias={CATEGORIAS} />);

    await usuario.click(screen.getByRole("button", { name: "GNSS" }));
    expect(parametro("equipamento")).toBe("i93");
    expect(parametro("item")).toBe("base-e-rover");

    await usuario.click(screen.getByRole("button", { name: "i73" }));
    expect(parametro("equipamento")).toBe("i73");
    expect(parametro("item")).toBeNull();
    expect(screen.getByRole("button", { name: "i73" })).toHaveAttribute("aria-pressed", "true");
  });
});
