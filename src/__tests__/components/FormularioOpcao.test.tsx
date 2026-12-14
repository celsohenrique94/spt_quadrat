import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormularioOpcao } from "@/components/FormularioOpcao";
import { MENSAGENS_FALHA, falhaGeral, type EstadoFormulario } from "@/lib/estadoFormulario";
import { salvarEAguardarResposta } from "@/__tests__/auxiliaresFormulario";

type Acao = (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;

function camposEnviados(acao: ReturnType<typeof vi.fn<Acao>>, chamada = 0) {
  return Object.fromEntries(acao.mock.calls[chamada][1].entries());
}

const CONTRATOS = [
  { id: 1, nome: "IPPUC" },
  { id: 2, nome: "PMC" },
];

describe("FormularioOpcao — Registrar", () => {
  it("mostra o erro em vermelho no campo e mantém o que foi digitado", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) => ({
      situacao: "erro",
      erros: { nome: 'Já existe "IPPUC".' },
      valores: { nome: String(formulario.get("nome")) },
    }));
    render(<FormularioOpcao acao={acao} modo="registrar" exemplo="Ex.: IPPUC" />);

    await usuario.type(screen.getByLabelText("Nome"), "ippuc");
    await salvarEAguardarResposta(usuario, acao);

    const mensagem = await screen.findByText('Já existe "IPPUC".');
    expect(mensagem).toHaveClass("text-erro");
    expect(screen.getByLabelText("Nome")).toHaveValue("ippuc");
    expect(screen.getByLabelText("Nome")).toHaveAccessibleDescription('Já existe "IPPUC".');
    expect(screen.queryByText("Registro concluído.")).not.toBeInTheDocument();
  });

  it("quando não consegue salvar, mostra o aviso em vermelho e mantém o que foi digitado", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) =>
      falhaGeral(MENSAGENS_FALHA.salvar, { nome: String(formulario.get("nome")) }),
    );
    render(<FormularioOpcao acao={acao} modo="registrar" exemplo="Ex.: IPPUC" />);

    await usuario.type(screen.getByLabelText("Nome"), "ippuc");
    await salvarEAguardarResposta(usuario, acao);

    expect(await screen.findByText(MENSAGENS_FALHA.salvar)).toHaveClass("text-erro");
    expect(screen.getByLabelText("Nome")).toHaveValue("ippuc");
  });

  it("mostra a mensagem verde de sucesso e limpa o campo para o próximo registro", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async () => ({
      situacao: "sucesso",
      mensagem: "Registro concluído.",
      erros: {},
      valores: {},
    }));
    render(<FormularioOpcao acao={acao} modo="registrar" exemplo="Ex.: IPPUC" />);

    await usuario.type(screen.getByLabelText("Nome"), "ippuc");
    await salvarEAguardarResposta(usuario, acao);

    expect(await screen.findByText("Registro concluído.")).toHaveClass("text-sucesso");
    expect(screen.getByLabelText("Nome")).toHaveValue("");
    expect(camposEnviados(acao)).toEqual({ nome: "ippuc" });
  });

  it("envia a opção escolhida da tabela pai e a mantém depois de um erro", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) => ({
      situacao: "erro",
      erros: { nome: "Preencha este campo." },
      valores: Object.fromEntries([...formulario.entries()].map(([campo, valor]) => [campo, String(valor)])),
    }));
    render(
      <FormularioOpcao
        acao={acao}
        modo="registrar"
        exemplo="Ex.: i93"
        pai={{
          campo: "categoriaEquipamentoId",
          rotulo: "Categoria de equipamento",
          tabela: "categorias-equipamento",
          opcoes: [{ id: 4, nome: "GNSS" }],
        }}
      />,
    );

    await usuario.selectOptions(screen.getByLabelText("Categoria de equipamento"), "GNSS");
    await salvarEAguardarResposta(usuario, acao);

    await screen.findByText("Preencha este campo.");
    expect(camposEnviados(acao)).toEqual({ categoriaEquipamentoId: "4", nome: "" });
    expect(screen.getByLabelText("Categoria de equipamento")).toHaveValue("4");
  });
});

describe("FormularioOpcao — tabela pai vazia", () => {
  it("avisa que falta cadastrar o pai e leva ao cadastro em outra aba", () => {
    render(
      <FormularioOpcao
        acao={vi.fn<Acao>()}
        modo="registrar"
        exemplo="Ex.: Superfícies"
        pai={{ campo: "softwareId", rotulo: "Software", tabela: "softwares", opcoes: [] }}
      />,
    );

    expect(screen.getByLabelText("Software")).toBeDisabled();
    expect(screen.getByLabelText("Software")).toHaveAccessibleDescription(/Nenhum software cadastrado\./);
    expect(screen.getByRole("link", { name: "Opções → Softwares" })).toHaveAttribute("target", "_blank");
  });
});

describe("FormularioOpcao — Editar", () => {
  it("só mostra o formulário depois de escolher a opção, já preenchido com ela", async () => {
    const usuario = userEvent.setup();
    render(<FormularioOpcao acao={vi.fn<Acao>()} modo="editar" exemplo="Ex.: IPPUC" opcoesCadastradas={CONTRATOS} />);

    expect(screen.queryByLabelText("Nome")).not.toBeInTheDocument();

    await usuario.selectOptions(screen.getByLabelText("Opção cadastrada"), "PMC");
    expect(screen.getByLabelText("Nome")).toHaveValue("PMC");

    await usuario.selectOptions(screen.getByLabelText("Opção cadastrada"), "IPPUC");
    expect(screen.getByLabelText("Nome")).toHaveValue("IPPUC");
  });

  it("envia o id escolhido e, depois de um erro, não leva o texto digitado para outra opção", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) => ({
      situacao: "erro",
      erros: { nome: 'Já existe "IPPUC".' },
      valores: { id: String(formulario.get("id")), nome: String(formulario.get("nome")) },
    }));
    render(<FormularioOpcao acao={acao} modo="editar" exemplo="Ex.: IPPUC" opcoesCadastradas={CONTRATOS} />);

    await usuario.selectOptions(screen.getByLabelText("Opção cadastrada"), "PMC");
    await usuario.clear(screen.getByLabelText("Nome"));
    await usuario.type(screen.getByLabelText("Nome"), "ippuc");
    await salvarEAguardarResposta(usuario, acao);

    await screen.findByText('Já existe "IPPUC".');
    expect(camposEnviados(acao)).toEqual({ id: "2", nome: "ippuc" });
    expect(screen.getByLabelText("Nome")).toHaveValue("ippuc");

    await usuario.selectOptions(screen.getByLabelText("Opção cadastrada"), "IPPUC");
    expect(screen.getByLabelText("Nome")).toHaveValue("IPPUC");
    expect(screen.queryByText('Já existe "IPPUC".')).not.toBeInTheDocument();
  });

  it("depois de salvar continua na mesma opção e mostra a mensagem de sucesso", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) => ({
      situacao: "sucesso",
      mensagem: "Edição concluída.",
      erros: {},
      valores: { id: String(formulario.get("id")), nome: String(formulario.get("nome")) },
    }));
    render(<FormularioOpcao acao={acao} modo="editar" exemplo="Ex.: IPPUC" opcoesCadastradas={CONTRATOS} />);

    await usuario.selectOptions(screen.getByLabelText("Opção cadastrada"), "PMC");
    await usuario.type(screen.getByLabelText("Nome"), " Curitiba");
    await salvarEAguardarResposta(usuario, acao);

    expect(await screen.findByText("Edição concluída.")).toHaveClass("text-sucesso");
    expect(camposEnviados(acao)).toEqual({ id: "2", nome: "PMC Curitiba" });
    expect(screen.getByLabelText("Opção cadastrada")).toHaveValue("2");
  });
});

describe("FormularioOpcao — Salvar só com alteração", () => {
  it("no Registrar, o Salvar começa liberado", () => {
    render(<FormularioOpcao acao={vi.fn<Acao>()} modo="registrar" exemplo="Ex.: IPPUC" />);
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
    expect(screen.queryByText("Nenhuma alteração para salvar.")).not.toBeInTheDocument();
  });

  it("no Editar, libera ao mudar e volta a bloquear ao desfazer; espaços nas pontas não contam", async () => {
    const usuario = userEvent.setup();
    render(<FormularioOpcao acao={vi.fn<Acao>()} modo="editar" exemplo="Ex.: IPPUC" opcoesCadastradas={CONTRATOS} />);
    await usuario.selectOptions(screen.getByLabelText("Opção cadastrada"), "PMC");
    const salvar = screen.getByRole("button", { name: "Salvar" });
    const nome = screen.getByLabelText("Nome");

    expect(salvar).toBeDisabled();
    expect(screen.getByText("Nenhuma alteração para salvar.")).toBeInTheDocument();

    await usuario.type(nome, " Curitiba");
    expect(salvar).toBeEnabled();
    expect(screen.queryByText("Nenhuma alteração para salvar.")).not.toBeInTheDocument();

    await usuario.clear(nome);
    await usuario.type(nome, "  PMC  ");
    expect(salvar).toBeDisabled();

    // Trocar de opção compara com a nova.
    await usuario.type(nome, "X");
    expect(salvar).toBeEnabled();
    await usuario.selectOptions(screen.getByLabelText("Opção cadastrada"), "IPPUC");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  });

  it("depois de um erro continua liberado; depois de salvar, compara com o registro recarregado", async () => {
    const usuario = userEvent.setup();
    const acao = vi
      .fn<Acao>()
      .mockImplementationOnce(async (_estado, formulario) => ({
        situacao: "erro",
        erros: { nome: 'Já existe "IPPUC".' },
        valores: { id: String(formulario.get("id")), nome: String(formulario.get("nome")) },
      }))
      .mockImplementationOnce(async (_estado, formulario) => ({
        situacao: "sucesso",
        mensagem: "Edição concluída.",
        erros: {},
        valores: { id: String(formulario.get("id")), nome: String(formulario.get("nome")) },
      }));
    const { rerender } = render(
      <FormularioOpcao acao={acao} modo="editar" exemplo="Ex.: IPPUC" opcoesCadastradas={CONTRATOS} />,
    );
    await usuario.selectOptions(screen.getByLabelText("Opção cadastrada"), "PMC");

    await usuario.clear(screen.getByLabelText("Nome"));
    await usuario.type(screen.getByLabelText("Nome"), "ippuc");
    await salvarEAguardarResposta(usuario, acao);
    await screen.findByText('Já existe "IPPUC".');
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();

    await usuario.clear(screen.getByLabelText("Nome"));
    await usuario.type(screen.getByLabelText("Nome"), "PMC Curitiba");
    await salvarEAguardarResposta(usuario, acao);
    await screen.findByText("Edição concluída.");
    // A página recarrega as opções depois de salvar: o registro gravado passa a ser "PMC Curitiba".
    rerender(
      <FormularioOpcao
        acao={acao}
        modo="editar"
        exemplo="Ex.: IPPUC"
        opcoesCadastradas={[CONTRATOS[0], { id: 2, nome: "PMC Curitiba" }]}
      />,
    );
    expect(screen.getByLabelText("Nome")).toHaveValue("PMC Curitiba");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();

    await usuario.type(screen.getByLabelText("Nome"), "!");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
    await usuario.type(screen.getByLabelText("Nome"), "{Backspace}");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  });
});
