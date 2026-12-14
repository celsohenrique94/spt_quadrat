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
        pai={{ campo: "categoriaEquipamentoId", rotulo: "Categoria de equipamento", opcoes: [{ id: 4, nome: "GNSS" }] }}
      />,
    );

    await usuario.selectOptions(screen.getByLabelText("Categoria de equipamento"), "GNSS");
    await salvarEAguardarResposta(usuario, acao);

    await screen.findByText("Preencha este campo.");
    expect(camposEnviados(acao)).toEqual({ categoriaEquipamentoId: "4", nome: "" });
    expect(screen.getByLabelText("Categoria de equipamento")).toHaveValue("4");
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
    await salvarEAguardarResposta(usuario, acao);

    expect(await screen.findByText("Edição concluída.")).toHaveClass("text-sucesso");
    expect(screen.getByLabelText("Opção cadastrada")).toHaveValue("2");
    expect(screen.getByLabelText("Nome")).toHaveValue("PMC");
  });
});
