import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLayoutEffect } from "react";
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

describe("FormularioProcedimento — Versão do software", () => {
  it("fica bloqueada até o software ser preenchido, e apagar o software apaga a versão", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async () => ({ situacao: "inicial", erros: {}, valores: {} }));
    render(<FormularioProcedimento acao={acao} modo="registrar" opcoes={OPCOES} />);
    const software = screen.getByLabelText(/^Software/);
    const versao = screen.getByLabelText(/^Versão do software/);

    expect(versao).toHaveAttribute("readonly");
    expect(versao).toHaveAttribute("placeholder", "Preencha o software primeiro");
    await usuario.type(versao, "8.0");
    expect(versao).toHaveValue("");

    await usuario.type(software, "LandStar 8");
    expect(versao).not.toHaveAttribute("readonly");
    await usuario.type(versao, "8.0.1.7");
    expect(versao).toHaveValue("8.0.1.7");

    // Só espaços contam como vazio.
    await usuario.clear(software);
    await usuario.type(software, "  ");
    expect(versao).toHaveValue("");
    expect(versao).toHaveAttribute("readonly");

    await salvarEAguardarResposta(usuario, acao);
    expect(acao.mock.calls[0][1].get("versaoSoftware")).toBe("");
  });

  it("software digitado antes de a página carregar é lido quando ela fica pronta, e libera a versão", async () => {
    // Roda antes do formulário ficar pronto: faz o papel de quem digita com a página ainda carregando.
    function ComSoftwareDigitadoAntes() {
      useLayoutEffect(() => {
        (document.getElementById("procedimento-software") as HTMLInputElement).value = "LandStar 8";
      }, []);
      return <FormularioProcedimento acao={vi.fn<Acao>()} modo="registrar" opcoes={OPCOES} />;
    }
    render(<ComSoftwareDigitadoAntes />);

    await vi.waitFor(() => expect(screen.getByLabelText(/^Versão do software/)).not.toHaveAttribute("readonly"));
    expect(screen.getByLabelText(/^Software/)).toHaveValue("LandStar 8");
  });

  it("no Editar, a versão gravada vem liberada junto com o software", async () => {
    const usuario = userEvent.setup();
    renderizarEditar();
    await abrirNtripDoI93(usuario);

    expect(screen.getByLabelText(/^Versão do software/)).toHaveValue("8.0.1.7");
    expect(screen.getByLabelText(/^Versão do software/)).not.toHaveAttribute("readonly");
  });
});

describe("FormularioProcedimento — cadastros que faltam", () => {
  it("sem categorias de equipamento, avisa e leva ao cadastro em outra aba", () => {
    render(
      <FormularioProcedimento
        acao={vi.fn<Acao>()}
        modo="registrar"
        opcoes={{ categoriasEquipamento: [], equipamentos: [] }}
      />,
    );

    expect(screen.getByLabelText("Categoria")).toBeDisabled();
    expect(screen.getByText(/Nenhuma categoria de equipamento cadastrada\./)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Opções → Categorias de equipamento" })).toHaveAttribute(
      "href",
      "/admin/opcoes/categorias-equipamento/registrar",
    );
    // O Equipamento espera a categoria: o aviso dele só vale depois.
    expect(screen.queryByText(/Nenhum equipamento/)).not.toBeInTheDocument();
  });

  it("categoria sem equipamentos avisa só depois de escolhida", async () => {
    const usuario = userEvent.setup();
    render(
      <FormularioProcedimento
        acao={vi.fn<Acao>()}
        modo="registrar"
        opcoes={{ ...OPCOES, categoriasEquipamento: [...OPCOES.categoriasEquipamento, { id: 3, nome: "Nível" }] }}
      />,
    );

    await usuario.selectOptions(screen.getByLabelText("Categoria"), "GNSS");
    expect(screen.queryByText(/Nenhum equipamento/)).not.toBeInTheDocument();

    await usuario.selectOptions(screen.getByLabelText("Categoria"), "Nível");
    expect(screen.getByLabelText("Equipamento")).toBeDisabled();
    expect(screen.getByLabelText("Equipamento")).toHaveAccessibleDescription(
      /Nenhum equipamento cadastrado nesta categoria\./,
    );
    expect(screen.getByRole("link", { name: "Opções → Equipamentos" })).toHaveAttribute(
      "href",
      "/admin/opcoes/equipamentos/registrar",
    );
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
