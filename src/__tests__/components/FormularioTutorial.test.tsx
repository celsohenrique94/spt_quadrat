import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormularioTutorial } from "@/components/FormularioTutorial";
import type { EstadoFormulario } from "@/lib/estadoFormulario";
import type { TutorialCadastrado } from "@/lib/tutoriais";
import { salvarEAguardarResposta } from "@/__tests__/auxiliaresFormulario";

type Acao = (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;

const OPCOES = {
  softwares: [
    { id: 1, nome: "Civil 3D" },
    { id: 2, nome: "ClickUp" },
  ],
  categoriasTutorial: [
    { id: 10, nome: "Superfícies", paiId: 1 },
    { id: 11, nome: "Vetorização", paiId: 1 },
    { id: 20, nome: "Tarefas", paiId: 2 },
  ],
};

const TUTORIAIS: TutorialCadastrado[] = [
  {
    id: 1,
    softwareId: 1,
    softwareNome: "Civil 3D",
    categoriaTutorialId: 10,
    rotulo: "SUPERFÍCIE",
    titulo: "Criar Superfície",
    comando: "Create Surface",
    descricao: "Cria a superfície a partir dos pontos.",
    linkVideo: null,
    passos: [
      { descricao: "Abrir o Prospector", linkFoto: null, linkVideo: null },
      { descricao: "Clicar em Create Surface", linkFoto: "https://res.cloudinary.com/demo/p.png", linkVideo: null },
    ],
    observacao: null,
  },
  {
    id: 2,
    softwareId: 2,
    softwareNome: "ClickUp",
    categoriaTutorialId: 20,
    rotulo: "ROTINA",
    titulo: "Abrir Tarefa",
    comando: null,
    descricao: "Como abrir uma tarefa.",
    linkVideo: null,
    passos: [{ descricao: "Clicar em Nova tarefa", linkFoto: null, linkVideo: null }],
    observacao: null,
  },
];

// Simula o servidor recusando o envio e devolvendo o que foi digitado.
function acaoComErro(erros: Record<string, string>) {
  return vi.fn<Acao>(async (_estado, formulario) => ({
    situacao: "erro",
    erros,
    valores: Object.fromEntries([...formulario.entries()].map(([campo, valor]) => [campo, String(valor)])),
  }));
}

function passoAPasso() {
  return within(screen.getByRole("group", { name: "Passo a passo" }));
}

function renderizarRegistrar(acao: Acao = vi.fn<Acao>()) {
  return render(<FormularioTutorial acao={acao} modo="registrar" opcoes={OPCOES} />);
}

describe("FormularioTutorial — Software e Categoria", () => {
  it("bloqueia a Categoria até escolher o software e mostra só as categorias dele", async () => {
    const usuario = userEvent.setup();
    renderizarRegistrar();

    expect(screen.getByLabelText("Categoria")).toBeDisabled();

    await usuario.selectOptions(screen.getByLabelText("Software"), "Civil 3D");
    const categoria = screen.getByLabelText("Categoria");
    expect(categoria).toBeEnabled();
    expect(within(categoria).getAllByRole("option").map((opcao) => opcao.textContent)).toEqual([
      "Selecione",
      "Superfícies",
      "Vetorização",
    ]);

    await usuario.selectOptions(categoria, "Vetorização");
    await usuario.selectOptions(screen.getByLabelText("Software"), "ClickUp");
    expect(screen.getByLabelText("Categoria")).toHaveValue("");
  });
});

describe("FormularioTutorial — cadastros que faltam", () => {
  it("sem softwares, avisa no Software e leva ao cadastro em outra aba", () => {
    render(
      <FormularioTutorial acao={vi.fn<Acao>()} modo="registrar" opcoes={{ softwares: [], categoriasTutorial: [] }} />,
    );

    expect(screen.getByLabelText("Software")).toBeDisabled();
    expect(screen.getByText(/Nenhum software cadastrado\./)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Opções → Softwares" })).toHaveAttribute(
      "href",
      "/admin/opcoes/softwares/registrar",
    );
  });

  it("software sem categorias avisa na Categoria depois de escolhido", async () => {
    const usuario = userEvent.setup();
    render(
      <FormularioTutorial
        acao={vi.fn<Acao>()}
        modo="registrar"
        opcoes={{ ...OPCOES, softwares: [...OPCOES.softwares, { id: 3, nome: "QGIS" }] }}
      />,
    );

    await usuario.selectOptions(screen.getByLabelText("Software"), "QGIS");
    expect(screen.getByLabelText("Categoria")).toBeDisabled();
    expect(screen.getByText(/Nenhuma categoria de tutorial cadastrada neste software\./)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Opções → Categorias de tutorial" })).toHaveAttribute(
      "href",
      "/admin/opcoes/categorias-tutorial/registrar",
    );
  });
});

describe("FormularioTutorial — passo a passo", () => {
  it("começa com um passo, adiciona e remove, e envia os passos na ordem da tela", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async () => ({ situacao: "inicial", erros: {}, valores: {} }));
    renderizarRegistrar(acao);

    expect(passoAPasso().getByLabelText("Passo 1")).toBeInTheDocument();
    expect(passoAPasso().queryByLabelText("Passo 2")).not.toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "+ Adicionar passo" }));
    await usuario.click(screen.getByRole("button", { name: "+ Adicionar passo" }));
    await usuario.type(passoAPasso().getByLabelText("Passo 1"), "primeiro");
    await usuario.type(passoAPasso().getByLabelText("Passo 2"), "segundo");
    await usuario.type(passoAPasso().getByLabelText("Passo 3"), "terceiro");

    await usuario.click(screen.getByRole("button", { name: "Remover passo 2" }));
    expect(passoAPasso().getByLabelText("Passo 2")).toHaveValue("terceiro");

    await salvarEAguardarResposta(usuario, acao);
    const enviado = acao.mock.calls[0][1];
    const descricoes = [...enviado.entries()].filter(([campo]) => /^passos\.\d+\.descricao$/.test(campo));
    expect(descricoes.map(([, valor]) => valor)).toEqual(["primeiro", "terceiro"]);
  });

  it("deixa remover todos os passos e mostra o aviso do servidor", async () => {
    const usuario = userEvent.setup();
    const acao = acaoComErro({ passos: "Adicione pelo menos um passo." });
    renderizarRegistrar(acao);

    await usuario.click(screen.getByRole("button", { name: "Remover passo 1" }));
    expect(passoAPasso().queryByLabelText("Passo 1")).not.toBeInTheDocument();

    await salvarEAguardarResposta(usuario, acao);
    expect(await passoAPasso().findByText("Adicione pelo menos um passo.")).toHaveClass("text-erro");
  });

  it("mantém o erro no passo certo quando outro passo é removido depois do aviso", async () => {
    const usuario = userEvent.setup();
    const acao = acaoComErro({ "passos.1.linkFoto": "Informe um link válido, começando com https://." });
    renderizarRegistrar(acao);

    await usuario.click(screen.getByRole("button", { name: "+ Adicionar passo" }));
    await usuario.type(passoAPasso().getByLabelText("Passo 1"), "primeiro");
    await usuario.type(passoAPasso().getByLabelText("Passo 2"), "segundo");
    const fotosAntes = passoAPasso().getAllByLabelText(/Link da foto/);
    await usuario.type(fotosAntes[1], "foto.png");
    await salvarEAguardarResposta(usuario, acao);

    expect(await screen.findByText("Informe um link válido, começando com https://.")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Remover passo 1" }));
    expect(passoAPasso().getByLabelText("Passo 1")).toHaveValue("segundo");
    expect(passoAPasso().getByLabelText(/Link da foto/)).toHaveAttribute("aria-invalid", "true");
    expect(passoAPasso().getByLabelText(/Link da foto/)).toHaveValue("foto.png");
  });

  it("em dois erros seguidos, os passos voltam com o que foi digitado por último", async () => {
    const usuario = userEvent.setup();
    const acao = acaoComErro({ titulo: "Preencha este campo." });
    renderizarRegistrar(acao);

    await usuario.type(passoAPasso().getByLabelText("Passo 1"), "versão 1");
    await salvarEAguardarResposta(usuario, acao);
    expect(await screen.findByText("Preencha este campo.")).toBeInTheDocument();
    expect(passoAPasso().getByLabelText("Passo 1")).toHaveValue("versão 1");

    await usuario.clear(passoAPasso().getByLabelText("Passo 1"));
    await usuario.type(passoAPasso().getByLabelText("Passo 1"), "versão 2");
    await salvarEAguardarResposta(usuario, acao);

    await waitFor(() => expect(passoAPasso().getByLabelText("Passo 1")).toHaveValue("versão 2"));
  });
});

describe("FormularioTutorial — busca do Editar", () => {
  it("busca pelo título ou pelo rótulo e mostra o software ao lado", async () => {
    const usuario = userEvent.setup();
    render(<FormularioTutorial acao={vi.fn<Acao>()} modo="editar" opcoes={OPCOES} tutoriaisCadastrados={TUTORIAIS} />);

    await usuario.type(screen.getByLabelText("Buscar título ou rótulo"), "rotina");
    expect(screen.getByText("1 resultado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ClickUp.*Abrir Tarefa/ })).toBeInTheDocument();

    await usuario.clear(screen.getByLabelText("Buscar título ou rótulo"));
    await usuario.type(screen.getByLabelText("Buscar título ou rótulo"), "superficie");
    expect(screen.getByRole("button", { name: /Criar Superfície/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Abrir Tarefa/ })).not.toBeInTheDocument();
  });

  it("ao escolher, preenche o software, a categoria e os passos salvos", async () => {
    const usuario = userEvent.setup();
    render(<FormularioTutorial acao={vi.fn<Acao>()} modo="editar" opcoes={OPCOES} tutoriaisCadastrados={TUTORIAIS} />);

    await usuario.click(screen.getByRole("button", { name: /Criar Superfície/ }));

    expect(screen.getByLabelText("Software")).toHaveValue("1");
    expect(screen.getByLabelText("Categoria")).toHaveValue("10");
    expect(screen.getByLabelText(/Comando/)).toHaveValue("Create Surface");
    expect(passoAPasso().getByLabelText("Passo 1")).toHaveValue("Abrir o Prospector");
    expect(passoAPasso().getByLabelText("Passo 2")).toHaveValue("Clicar em Create Surface");
    expect(passoAPasso().getAllByLabelText(/Link da foto/)[1]).toHaveValue("https://res.cloudinary.com/demo/p.png");

    await usuario.click(screen.getByRole("button", { name: /Abrir Tarefa/ }));
    expect(screen.getByLabelText("Categoria")).toHaveValue("20");
    expect(passoAPasso().getByLabelText("Passo 1")).toHaveValue("Clicar em Nova tarefa");
    expect(passoAPasso().queryByLabelText("Passo 2")).not.toBeInTheDocument();
  });
});

describe("FormularioTutorial — Salvar só com alteração", () => {
  it("adicionar um passo libera o Salvar, e removê-lo volta a bloquear", async () => {
    const usuario = userEvent.setup();
    render(<FormularioTutorial acao={vi.fn<Acao>()} modo="editar" opcoes={OPCOES} tutoriaisCadastrados={TUTORIAIS} />);
    await usuario.click(screen.getByRole("button", { name: /Criar Superfície/ }));
    const salvar = screen.getByRole("button", { name: "Salvar" });

    expect(salvar).toBeDisabled();
    await usuario.click(screen.getByRole("button", { name: "+ Adicionar passo" }));
    expect(salvar).toBeEnabled();
    await usuario.click(screen.getByRole("button", { name: "Remover passo 3" }));
    expect(salvar).toBeDisabled();

    // Trocar a categoria também conta.
    await usuario.selectOptions(screen.getByLabelText("Categoria"), "11");
    expect(salvar).toBeEnabled();
  });
});
