import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DetalheOrdemServico } from "@/components/DetalheOrdemServico";
import type { OrdemServicoDetalhe } from "@/lib/leiturasOrdensServico";

const ORDEM: OrdemServicoDetalhe = {
  numero: 37,
  situacao: "EM_ANDAMENTO",
  dataInicio: "2026-12-14",
  prazoDias: 20,
  tempoServicoDias: null,
  equipe: "João e Pedro",
  descricao: "Levantamento do lote 4.",
  observacao: null,
  cliente: { cpfCnpj: "52998224725", nome: "João da Silva", contato: null, telefone: "41999998888", email: null },
  endereco: { endereco: "Rua XV, 100", bairro: "Centro", cidade: "Curitiba", uf: "PR", cep: "80020000" },
  tipoServico: "Georreferenciamento",
  equipamentos: ["Drone", "GNSS"],
};

function valorDe(rotulo: string) {
  return screen.getByText(rotulo, { selector: "dt" }).nextElementSibling?.textContent;
}

describe("DetalheOrdemServico", () => {
  it("mostra a OS com os dados formatados e a data-limite", () => {
    render(<DetalheOrdemServico ordem={ORDEM} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ordem de serviço nº 37");
    expect(screen.getByText("Em andamento")).toBeInTheDocument();
    expect(valorDe("Data de início")).toBe("14/12/2026");
    expect(valorDe("Prazo")).toBe("20 dias corridos");
    expect(valorDe("Data-limite")).toBe("03/01/2027");
    expect(valorDe("CPF ou CNPJ")).toBe("529.982.247-25");
    expect(valorDe("Telefone")).toBe("(41) 99999-8888");
    expect(valorDe("Cidade")).toBe("Curitiba - PR");
    expect(valorDe("CEP")).toBe("80020-000");
    expect(screen.getByText("Levantamento do lote 4.")).toBeInTheDocument();
  });

  it("mostra os equipamentos um por linha, cada um com uma caixa vazia para marcar à mão", () => {
    render(<DetalheOrdemServico ordem={ORDEM} />);

    const lista = within(screen.getByText("Equipamentos", { selector: "dt" }).nextElementSibling as HTMLElement);
    const linhas = lista.getAllByRole("listitem");
    expect(linhas.map((linha) => linha.textContent)).toEqual(["Drone", "GNSS"]);
    for (const linha of linhas) {
      expect(linha.querySelector("span[aria-hidden='true']")).not.toBeNull();
    }
    // Na folha a caixa é só desenho: não há o que marcar na tela.
    expect(lista.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("mostra cada equipe numa linha", () => {
    render(<DetalheOrdemServico ordem={{ ...ORDEM, equipe: "João e Pedro\nAna e Paulo" }} />);

    const lista = within(screen.getByText("Equipe", { selector: "dt" }).nextElementSibling as HTMLElement);
    expect(lista.getAllByRole("listitem").map((linha) => linha.textContent)).toEqual(["João e Pedro", "Ana e Paulo"]);
  });

  it("esconde o que não foi preenchido: contato, e-mail, observação e tempo de serviço", () => {
    render(<DetalheOrdemServico ordem={ORDEM} />);

    for (const rotulo of ["Contato", "E-mail", "Tempo de serviço"]) {
      expect(screen.queryByText(rotulo, { selector: "dt" })).not.toBeInTheDocument();
    }
    expect(screen.queryByRole("heading", { name: "Observação" })).not.toBeInTheDocument();
  });

  it("OS concluída mostra o tempo de serviço comparado com o prazo", () => {
    render(
      <DetalheOrdemServico
        ordem={{ ...ORDEM, situacao: "CONCLUIDA", tempoServicoDias: 15, observacao: "Cliente pediu cópia em PDF." }}
      />,
    );

    expect(screen.getByText("Concluída")).toBeInTheDocument();
    expect(valorDe("Tempo de serviço")).toBe("15 dias (5 dias antes do prazo)");
    expect(screen.getByRole("heading", { name: "Observação" })).toBeInTheDocument();
    expect(screen.getByText("Cliente pediu cópia em PDF.")).toBeInTheDocument();
  });
});
