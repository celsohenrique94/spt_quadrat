import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AcoesOrdemServico } from "@/components/AcoesOrdemServico";
import { MENSAGENS_FALHA, type EstadoFormulario } from "@/lib/estadoFormulario";

const { recarregarPagina } = vi.hoisted(() => ({ recarregarPagina: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: recarregarPagina }) }));

type Acao = (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;

// O jsdom não abre a janela de confirmação (<dialog>): a simulação marca como aberta ou fechada e, ao fechar,
// avisa como o navegador (evento "close").
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});

beforeEach(() => {
  vi.clearAllMocks();
});

function renderizarEmAndamento(concluir = vi.fn<Acao>(), cancelar = vi.fn<Acao>()) {
  render(<AcoesOrdemServico numero={37} finalizacao={{ concluir, cancelar }} />);
  return { concluir, cancelar };
}

describe("AcoesOrdemServico", () => {
  it("OS concluída ou cancelada: só Imprimir, que abre a impressão do navegador", async () => {
    const usuario = userEvent.setup();
    const imprimir = vi.spyOn(window, "print").mockImplementation(() => {});
    render(<AcoesOrdemServico numero={37} />);

    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("link", { name: "Editar" })).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Imprimir" }));
    expect(imprimir).toHaveBeenCalledOnce();
    imprimir.mockRestore();
  });

  it("OS em andamento: Editar leva para a edição dela", () => {
    renderizarEmAndamento();
    expect(screen.getByRole("link", { name: "Editar" })).toHaveAttribute("href", "/admin/ordens-servico/37/editar");
  });

  it("Concluir só libera a confirmação com o número da OS digitado e envia o tempo de serviço", async () => {
    const usuario = userEvent.setup();
    const { concluir } = renderizarEmAndamento(
      vi.fn<Acao>(async () => ({ situacao: "sucesso", mensagem: "OS concluída.", erros: {}, valores: {} })),
    );

    await usuario.click(screen.getByRole("button", { name: "Concluir" }));
    const janela = screen.getByRole("dialog", { name: "Concluir a OS nº 37" });
    const confirmar = within(janela).getByRole("button", { name: "Concluir OS" });
    expect(within(janela).getByText(/não pode mais ser editada/)).toBeInTheDocument();
    expect(confirmar).toBeDisabled();

    await usuario.type(within(janela).getByLabelText("Tempo de serviço (dias corridos)"), "15");
    await usuario.type(within(janela).getByLabelText("Digite 37 para confirmar"), "38");
    expect(confirmar).toBeDisabled();
    await usuario.clear(within(janela).getByLabelText("Digite 37 para confirmar"));
    await usuario.type(within(janela).getByLabelText("Digite 37 para confirmar"), "37");
    expect(confirmar).toBeEnabled();

    await usuario.click(confirmar);
    await act(async () => {
      await concluir.mock.results.at(-1)?.value;
    });
    const enviado = concluir.mock.calls[0][1];
    expect(enviado.get("tempoServicoDias")).toBe("15");
    expect(enviado.get("numeroConfirmado")).toBe("37");
  });

  it("mostra o erro do tempo de serviço e o aviso geral sem fechar a janela", async () => {
    const usuario = userEvent.setup();
    const { concluir } = renderizarEmAndamento(
      vi.fn<Acao>(async () => ({
        situacao: "erro",
        mensagem: "Esta OS já foi concluída ou cancelada e não pode mais ser alterada.",
        erros: { tempoServicoDias: "Informe um número inteiro de dias, maior que zero." },
        valores: { tempoServicoDias: "0", numeroConfirmado: "37" },
      })),
    );

    await usuario.click(screen.getByRole("button", { name: "Concluir" }));
    const janela = screen.getByRole("dialog", { name: "Concluir a OS nº 37" });
    await usuario.type(within(janela).getByLabelText("Tempo de serviço (dias corridos)"), "0");
    await usuario.type(within(janela).getByLabelText("Digite 37 para confirmar"), "37");
    await usuario.click(within(janela).getByRole("button", { name: "Concluir OS" }));
    await act(async () => {
      await concluir.mock.results.at(-1)?.value;
    });

    expect(within(janela).getByText("Informe um número inteiro de dias, maior que zero.")).toBeInTheDocument();
    expect(within(janela).getByText(/já foi concluída ou cancelada/)).toBeInTheDocument();
    expect(within(janela).getByLabelText("Tempo de serviço (dias corridos)")).toHaveValue("0");
  });

  it("OS finalizada em outra aba: o aviso fica na janela e, ao fechar, a página é recarregada", async () => {
    const usuario = userEvent.setup();
    const { cancelar } = renderizarEmAndamento(
      undefined,
      vi.fn<Acao>(async () => ({
        situacao: "erro",
        mensagem: MENSAGENS_FALHA.ordemFinalizada,
        erros: {},
        valores: { numeroConfirmado: "37" },
      })),
    );

    await usuario.click(screen.getByRole("button", { name: "Cancelar OS" }));
    const janela = screen.getByRole("dialog", { name: "Cancelar a OS nº 37" });
    await usuario.type(within(janela).getByLabelText("Digite 37 para confirmar"), "37");
    await usuario.click(within(janela).getByRole("button", { name: "Cancelar OS" }));
    await act(async () => {
      await cancelar.mock.results.at(-1)?.value;
    });

    expect(within(janela).getByText(MENSAGENS_FALHA.ordemFinalizada)).toBeInTheDocument();
    expect(recarregarPagina).not.toHaveBeenCalled();
    await usuario.click(within(janela).getByRole("button", { name: "Voltar" }));
    expect(recarregarPagina).toHaveBeenCalledOnce();
  });

  it("Cancelar OS pede só o número, e Voltar fecha a janela sem enviar", async () => {
    const usuario = userEvent.setup();
    const { cancelar } = renderizarEmAndamento();

    await usuario.click(screen.getByRole("button", { name: "Cancelar OS" }));
    const janela = screen.getByRole("dialog", { name: "Cancelar a OS nº 37" });
    expect(within(janela).queryByLabelText(/Tempo de serviço/)).not.toBeInTheDocument();
    expect(within(janela).getByLabelText("Digite 37 para confirmar")).toBeInTheDocument();

    await usuario.click(within(janela).getByRole("button", { name: "Voltar" }));
    expect(janela).not.toHaveAttribute("open");
    expect(cancelar).not.toHaveBeenCalled();
    // Sem aviso de OS finalizada, fechar não recarrega a página.
    expect(recarregarPagina).not.toHaveBeenCalled();
  });
});
