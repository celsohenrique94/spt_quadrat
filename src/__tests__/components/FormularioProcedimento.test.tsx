import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormularioProcedimento } from "@/components/FormularioProcedimento";
import type { EstadoFormulario } from "@/lib/estadoFormulario";
import type { ProcedimentoCadastrado } from "@/lib/procedimentosEquipamento";
import { salvarEAguardarResposta } from "@/__tests__/auxiliaresFormulario";

type Acao = (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;

const OPCOES = {
  categoriasEquipamento: [
    { id: 1, nome: "GNSS" },
    { id: 2, nome: "Estação Total" },
  ],
  equipamentos: [
    { id: 7, nome: "i73", paiId: 1 },
    { id: 8, nome: "i93", paiId: 1 },
    { id: 9, nome: "R2", paiId: 2 },
  ],
};

const NTRIP_I93: ProcedimentoCadastrado = {
  id: 3,
  categoriaEquipamentoId: 1,
  equipamentoId: 8,
  titulo: "Configuração NTRIP",
  descricao: "Conecta o receptor à rede de correção.",
  software: "LandStar 8",
  versaoSoftware: "8.0.1.7",
  passos: [
    { descricao: "Conectar o Bluetooth do coletor", linkFoto: null, linkVideo: null },
    { descricao: "Abrir o LandStar 8", linkFoto: null, linkVideo: "https://youtu.be/x" },
  ],
  observacao: null,
};

// Mesmo título em outro equipamento: o banco permite.
const NTRIP_I73: ProcedimentoCadastrado = { ...NTRIP_I93, id: 4, equipamentoId: 7, passos: [NTRIP_I93.passos[0]] };

const PROCEDIMENTOS = [NTRIP_I93, NTRIP_I73];

function escolha() {
  return within(screen.getByRole("group", { name: "Escolha o procedimento" }));
}

function renderizarEditar(acao: Acao = vi.fn<Acao>(), procedimentos = PROCEDIMENTOS) {
  return render(
    <FormularioProcedimento acao={acao} modo="editar" opcoes={OPCOES} procedimentosCadastrados={procedimentos} />,
  );
}

async function abrirNtripDoI93(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.selectOptions(escolha().getByLabelText("Categoria"), "GNSS");
  await usuario.selectOptions(escolha().getByLabelText("Equipamento"), "i93");
  await usuario.selectOptions(escolha().getByLabelText("Procedimento"), "Configuração NTRIP");
}

describe("FormularioProcedimento — Registrar", () => {
  it("bloqueia o Equipamento até escolher a categoria e mostra só os equipamentos dela", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async () => ({ situacao: "inicial", erros: {}, valores: {} }));
    render(<FormularioProcedimento acao={acao} modo="registrar" opcoes={OPCOES} />);

    expect(screen.getByLabelText("Equipamento")).toBeDisabled();
    await usuario.selectOptions(screen.getByLabelText("Categoria"), "GNSS");
    expect(within(screen.getByLabelText("Equipamento")).getAllByRole("option").map((opcao) => opcao.textContent)).toEqual([
      "Selecione",
      "i73",
      "i93",
    ]);

    await usuario.selectOptions(screen.getByLabelText("Equipamento"), "i93");
    await usuario.type(screen.getByLabelText("Passo 1"), "Conectar o coletor");
    await salvarEAguardarResposta(usuario, acao);

    const enviado = acao.mock.calls[0][1];
    expect(enviado.get("equipamentoId")).toBe("8");
    expect(enviado.get("passos.0.descricao")).toBe("Conectar o coletor");
  });
});

describe("FormularioProcedimento — escolha do Editar", () => {
  it("escolhe categoria → equipamento → procedimento, cada select liberando o próximo", async () => {
    const usuario = userEvent.setup();
    renderizarEditar();

    expect(escolha().getByLabelText("Equipamento")).toBeDisabled();
    expect(escolha().getByLabelText("Procedimento")).toBeDisabled();
    expect(screen.queryByLabelText("Título")).not.toBeInTheDocument();

    await usuario.selectOptions(escolha().getByLabelText("Categoria"), "GNSS");
    await usuario.selectOptions(escolha().getByLabelText("Equipamento"), "i73");
    expect(
      within(escolha().getByLabelText("Procedimento")).getAllByRole("option").map((opcao) => opcao.textContent),
    ).toEqual(["Selecione", "Configuração NTRIP"]);

    await usuario.selectOptions(escolha().getByLabelText("Procedimento"), "Configuração NTRIP");
    expect(screen.getByLabelText("Passo 1")).toHaveValue("Conectar o Bluetooth do coletor");
    expect(screen.queryByLabelText("Passo 2")).not.toBeInTheDocument();

    // Trocar o equipamento fecha o procedimento aberto.
    await usuario.selectOptions(escolha().getByLabelText("Equipamento"), "i93");
    expect(escolha().getByLabelText("Procedimento")).toHaveValue("");
    expect(screen.queryByLabelText("Título")).not.toBeInTheDocument();
  });

  it("preenche o formulário, inclusive a categoria, o equipamento e os passos salvos", async () => {
    const usuario = userEvent.setup();
    renderizarEditar();

    await abrirNtripDoI93(usuario);

    const selectsDoFormulario = screen.getAllByLabelText("Equipamento");
    expect(selectsDoFormulario).toHaveLength(2);
    expect(selectsDoFormulario[1]).toHaveValue("8");
    expect(screen.getByLabelText("Título")).toHaveValue("Configuração NTRIP");
    expect(screen.getByLabelText(/Versão do software/)).toHaveValue("8.0.1.7");
    expect(screen.getByLabelText("Passo 2")).toHaveValue("Abrir o LandStar 8");
  });

  it("depois de salvar em outro equipamento, a escolha acompanha o procedimento e o formulário continua aberto", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) => ({
      situacao: "sucesso",
      mensagem: "Edição concluída.",
      erros: {},
      valores: Object.fromEntries([...formulario.entries()].map(([campo, valor]) => [campo, String(valor)])),
    }));
    const { rerender } = renderizarEditar(acao);

    await abrirNtripDoI93(usuario);
    await usuario.selectOptions(screen.getAllByLabelText("Equipamento")[1], "i73");
    await salvarEAguardarResposta(usuario, acao);
    expect(await screen.findByText("Edição concluída.")).toBeInTheDocument();

    // O servidor recarrega a lista com o procedimento já no i73.
    rerender(
      <FormularioProcedimento
        acao={acao}
        modo="editar"
        opcoes={OPCOES}
        procedimentosCadastrados={[{ ...NTRIP_I93, equipamentoId: 7 }, NTRIP_I73]}
      />,
    );

    expect(escolha().getByLabelText("Equipamento")).toHaveValue("7");
    expect(escolha().getByLabelText("Procedimento")).toHaveValue("3");
    expect(screen.getByLabelText("Título")).toHaveValue("Configuração NTRIP");
    expect(screen.getByText("Edição concluída.")).toBeInTheDocument();
  });
});
