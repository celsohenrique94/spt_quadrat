import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormularioTemplate } from "@/components/FormularioTemplate";
import type { EstadoFormulario } from "@/lib/estadoFormulario";
import type { TemplateCadastrado } from "@/lib/templatesMateriais";
import { salvarEAguardarResposta } from "@/__tests__/auxiliaresFormulario";

type Acao = (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;

const OPCOES = {
  contratos: [
    { id: 1, nome: "IPPUC" },
    { id: 2, nome: "PMC" },
  ],
  atividades: [{ id: 3, nome: "Planialtimetria" }],
  tiposArquivo: [{ id: 4, nome: "DWT" }],
};

const TEMPLATES: TemplateCadastrado[] = [
  {
    id: 10,
    titulo: "Template A",
    contratoId: 2,
    atividadeId: 3,
    tipoArquivoId: 4,
    versao: "1.0",
    linkDownload: "https://drive.google.com/a",
    descricao: "Descrição A",
    observacao: null,
  },
  {
    id: 11,
    titulo: "Template B",
    contratoId: 1,
    atividadeId: 3,
    tipoArquivoId: 4,
    versao: "2.0",
    linkDownload: "https://drive.google.com/b",
    descricao: "Descrição B",
    observacao: "Usar só no IPPUC",
  },
];

function valoresEnviados(formulario: FormData) {
  return Object.fromEntries([...formulario.entries()].map(([campo, valor]) => [campo, String(valor)]));
}

describe("FormularioTemplate — cadastros que faltam", () => {
  it("avisa em cada select cuja tabela está vazia, e só nele", () => {
    render(
      <FormularioTemplate
        acao={vi.fn<Acao>()}
        modo="registrar"
        opcoes={{ ...OPCOES, contratos: [], tiposArquivo: [] }}
      />,
    );

    expect(screen.getByLabelText("Contrato")).toHaveAccessibleDescription(/Nenhum contrato cadastrado\./);
    expect(screen.getByLabelText("Tipo de arquivo")).toHaveAccessibleDescription(/Nenhum tipo de arquivo cadastrado\./);
    expect(screen.getByLabelText("Atividade")).toBeEnabled();
    expect(screen.queryByText(/Nenhuma atividade/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Opções → Contratos" })).toHaveAttribute(
      "href",
      "/admin/opcoes/contratos/registrar",
    );
  });
});

describe("FormularioTemplate", () => {
  it("no Editar preenche todos os campos com o template escolhido, inclusive os selects", async () => {
    const usuario = userEvent.setup();
    render(
      <FormularioTemplate acao={vi.fn<Acao>()} modo="editar" opcoes={OPCOES} templatesCadastrados={TEMPLATES} />,
    );

    expect(screen.queryByLabelText("Título")).not.toBeInTheDocument();

    await usuario.selectOptions(screen.getByLabelText("Template cadastrado"), "Template A");
    expect(screen.getByLabelText("Título")).toHaveValue("Template A");
    expect(screen.getByLabelText("Contrato")).toHaveValue("2");
    expect(screen.getByLabelText("Versão")).toHaveValue("1.0");
    expect(screen.getByLabelText(/Observação/)).toHaveValue("");

    await usuario.selectOptions(screen.getByLabelText("Template cadastrado"), "Template B");
    expect(screen.getByLabelText("Contrato")).toHaveValue("1");
    expect(screen.getByLabelText(/Observação/)).toHaveValue("Usar só no IPPUC");
  });

  it("mostra o erro no campo certo e mantém tudo o que foi digitado e escolhido", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) => ({
      situacao: "erro",
      erros: { linkDownload: "Informe um link válido, começando com https://." },
      valores: valoresEnviados(formulario),
    }));
    render(<FormularioTemplate acao={acao} modo="registrar" opcoes={OPCOES} />);

    await usuario.type(screen.getByLabelText("Título"), "Template Novo");
    await usuario.selectOptions(screen.getByLabelText("Contrato"), "PMC");
    await usuario.type(screen.getByLabelText(/Link de download/), "drive.google.com");
    await usuario.type(screen.getByLabelText("Descrição"), "Linha 1\nLinha 2");
    await salvarEAguardarResposta(usuario, acao);

    expect(await screen.findByText("Informe um link válido, começando com https://.")).toHaveClass("text-erro");
    expect(screen.getByLabelText(/Link de download/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Título")).toHaveValue("Template Novo");
    expect(screen.getByLabelText("Contrato")).toHaveValue("2");
    expect(screen.getByLabelText("Descrição")).toHaveValue("Linha 1\nLinha 2");
  });

  it("depois de registrar mostra o sucesso em verde e limpa o formulário", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async () => ({
      situacao: "sucesso",
      mensagem: "Registro concluído.",
      erros: {},
      valores: {},
    }));
    render(<FormularioTemplate acao={acao} modo="registrar" opcoes={OPCOES} />);

    await usuario.type(screen.getByLabelText("Título"), "Template Novo");
    await usuario.selectOptions(screen.getByLabelText("Contrato"), "PMC");
    await salvarEAguardarResposta(usuario, acao);

    expect(await screen.findByText("Registro concluído.")).toHaveClass("text-sucesso");
    expect(screen.getByLabelText("Título")).toHaveValue("");
    expect(screen.getByLabelText("Contrato")).toHaveValue("");
  });
});
