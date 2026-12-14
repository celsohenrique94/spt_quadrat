import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLayoutEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { FormularioOrdemServico } from "@/components/FormularioOrdemServico";
import type { EstadoFormulario } from "@/lib/estadoFormulario";
import { salvarEAguardarResposta } from "@/__tests__/auxiliaresFormulario";

type Acao = (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;
type BuscarCliente = (cpfCnpj: string) => Promise<{ nome: string; contato: string; telefone: string; email: string } | null>;

const OPCOES = {
  tiposServico: [
    { id: 2, nome: "Georreferenciamento" },
    { id: 3, nome: "Levantamento Planialtimétrico" },
  ],
  equipamentos: [
    { id: 1, nome: "Drone" },
    { id: 4, nome: "GNSS" },
    { id: 5, nome: "Estação Total" },
  ],
};

const CLIENTE_CADASTRADO = { nome: "João da Silva", contato: "Maria", telefone: "(41) 99999-8888", email: "joao@exemplo.com" };

const OS_SALVA = {
  id: "37",
  cpfCnpj: "529.982.247-25",
  nome: "João da Silva",
  contato: "",
  telefone: "(41) 99999-8888",
  email: "",
  endereco: "Rua XV, 100",
  bairro: "Centro",
  cidade: "Curitiba",
  uf: "PR",
  cep: "80020-000",
  tipoServicoId: "2",
  equipamentos: "4,1",
  equipe: "João e Pedro",
  dataInicio: "2026-12-14",
  prazoDias: "20",
  descricao: "Levantamento do lote 4.",
  observacao: "",
};

function valoresEnviados(formulario: FormData) {
  return {
    ...Object.fromEntries([...formulario.entries()].map(([campo, valor]) => [campo, String(valor)])),
    equipamentos: formulario.getAll("equipamentos").join(","),
    // Como a ação devolve: uma equipe por linha.
    equipe: formulario.getAll("equipe").join("\n"),
  };
}

async function adicionarEquipamento(usuario: ReturnType<typeof userEvent.setup>, nome: string) {
  await usuario.selectOptions(screen.getByLabelText("Equipamento"), nome);
  await usuario.click(screen.getByRole("button", { name: "+ Adicionar equipamento" }));
}

function equipamentosAdicionados() {
  const lista = screen.queryByRole("list", { name: "Equipamentos adicionados" });
  return lista ? within(lista).getAllByRole("listitem").map((item) => item.textContent?.replace("Remover", "")) : [];
}

function opcoesDoEquipamento() {
  return within(screen.getByLabelText("Equipamento"))
    .getAllByRole("option")
    .map((opcao) => opcao.textContent);
}

function renderizarRegistro(buscarCliente = vi.fn<BuscarCliente>(async () => null), acao = vi.fn<Acao>()) {
  render(<FormularioOrdemServico acao={acao} modo="registrar" opcoes={OPCOES} buscarCliente={buscarCliente} />);
  return { buscarCliente, acao };
}

function renderizarRegistroSemOpcoes() {
  render(
    <FormularioOrdemServico
      acao={vi.fn<Acao>()}
      modo="registrar"
      opcoes={{ tiposServico: [], equipamentos: [] }}
      buscarCliente={vi.fn<BuscarCliente>()}
    />,
  );
}

describe("FormularioOrdemServico — cliente já cadastrado", () => {
  it("ao sair do CPF/CNPJ, preenche os dados do cliente e avisa que o cadastro dele será atualizado", async () => {
    const usuario = userEvent.setup();
    const { buscarCliente } = renderizarRegistro(vi.fn<BuscarCliente>(async () => CLIENTE_CADASTRADO));

    await usuario.type(screen.getByLabelText("CPF ou CNPJ"), "529.982.247-25");
    await usuario.tab();

    expect(buscarCliente).toHaveBeenCalledWith("52998224725");
    expect(await screen.findByText(/Cliente já cadastrado/)).toBeInTheDocument();
    expect(screen.getByLabelText("Nome ou razão social")).toHaveValue("João da Silva");
    expect(screen.getByLabelText(/Contato/)).toHaveValue("Maria");
    expect(screen.getByLabelText(/Telefone/)).toHaveValue("(41) 99999-8888");
    expect(screen.getByLabelText(/E-mail/)).toHaveValue("joao@exemplo.com");
  });

  it("sair de novo do campo com o mesmo documento não apaga o que foi mudado no cliente", async () => {
    const usuario = userEvent.setup();
    const { buscarCliente } = renderizarRegistro(vi.fn<BuscarCliente>(async () => CLIENTE_CADASTRADO));
    const cpfCnpj = screen.getByLabelText("CPF ou CNPJ");

    await usuario.type(cpfCnpj, "52998224725");
    await usuario.tab();
    await screen.findByText(/Cliente já cadastrado/);
    await usuario.clear(screen.getByLabelText("Nome ou razão social"));
    await usuario.type(screen.getByLabelText("Nome ou razão social"), "João da Silva Ltda");
    await usuario.click(cpfCnpj);
    await usuario.tab();

    expect(buscarCliente).toHaveBeenCalledOnce();
    expect(screen.getByLabelText("Nome ou razão social")).toHaveValue("João da Silva Ltda");
  });

  it("trocar para um documento sem cadastro (ou inválido) limpa os dados que vieram da busca", async () => {
    const usuario = userEvent.setup();
    renderizarRegistro(
      vi.fn<BuscarCliente>(async (documento) => (documento === "52998224725" ? CLIENTE_CADASTRADO : null)),
    );
    const cpfCnpj = screen.getByLabelText("CPF ou CNPJ");

    await usuario.type(cpfCnpj, "52998224725");
    await usuario.tab();
    await screen.findByText(/Cliente já cadastrado/);
    await usuario.clear(cpfCnpj);
    await usuario.type(cpfCnpj, "11.222.333/0001-81");
    await usuario.tab();

    expect(screen.queryByText(/Cliente já cadastrado/)).not.toBeInTheDocument();
    for (const rotulo of ["Nome ou razão social", /Contato/, /Telefone/, /E-mail/]) {
      expect(screen.getByLabelText(rotulo)).toHaveValue("");
    }

    await usuario.clear(cpfCnpj);
    await usuario.type(cpfCnpj, "52998224725");
    await usuario.tab();
    await screen.findByText(/Cliente já cadastrado/);
    await usuario.clear(cpfCnpj);
    await usuario.type(cpfCnpj, "529");
    await usuario.tab();
    expect(screen.getByLabelText("Nome ou razão social")).toHaveValue("");
  });

  it("os dados digitados à mão não são apagados ao trocar o documento", async () => {
    const usuario = userEvent.setup();
    renderizarRegistro();
    const cpfCnpj = screen.getByLabelText("CPF ou CNPJ");

    await usuario.type(cpfCnpj, "111.444.777-35");
    await usuario.tab();
    await usuario.type(screen.getByLabelText("Nome ou razão social"), "Maria Souza");
    await usuario.clear(cpfCnpj);
    await usuario.type(cpfCnpj, "529.982.247-25");
    await usuario.tab();

    expect(screen.getByLabelText("Nome ou razão social")).toHaveValue("Maria Souza");
  });

  it("quando a busca falha (banco ou rede fora), avisa e deixa preencher os dados normalmente", async () => {
    const usuario = userEvent.setup();
    renderizarRegistro(vi.fn<BuscarCliente>(async () => Promise.reject(new Error("rede fora"))));
    const cpfCnpj = screen.getByLabelText("CPF ou CNPJ");

    await usuario.type(cpfCnpj, "52998224725");
    await usuario.tab();

    expect(await screen.findByText(/Não foi possível conferir agora se o cliente já está cadastrado/)).toBeInTheDocument();
    expect(screen.queryByText(/Cliente já cadastrado/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Nome ou razão social")).not.toHaveAttribute("readonly");

    // Trocar o documento tira o aviso até a próxima busca.
    await usuario.clear(cpfCnpj);
    await usuario.type(cpfCnpj, "529");
    await usuario.tab();
    expect(screen.queryByText(/Não foi possível conferir agora/)).not.toBeInTheDocument();
  });

  it("documento inválido não é procurado, e cliente novo não preenche nada nem mostra o aviso", async () => {
    const usuario = userEvent.setup();
    const { buscarCliente } = renderizarRegistro();
    const cpfCnpj = screen.getByLabelText("CPF ou CNPJ");

    await usuario.type(cpfCnpj, "529.982.247-24");
    await usuario.tab();
    expect(buscarCliente).not.toHaveBeenCalled();

    await usuario.clear(cpfCnpj);
    await usuario.type(cpfCnpj, "11.222.333/0001-81");
    await usuario.tab();
    expect(buscarCliente).toHaveBeenCalledWith("11222333000181");
    expect(screen.queryByText(/Cliente já cadastrado/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Nome ou razão social")).toHaveValue("");
  });
});

describe("FormularioOrdemServico — dados do cliente só depois do documento", () => {
  const ROTULOS_CLIENTE = ["Nome ou razão social", /Contato/, /Telefone/, /E-mail/];

  it("no Registrar, ficam bloqueados até o documento ficar completo e a busca terminar, sem precisar sair do campo", async () => {
    const usuario = userEvent.setup();
    let responderBusca: (cliente: null) => void = () => {};
    const buscarCliente = vi.fn<BuscarCliente>(
      () =>
        new Promise((responder) => {
          responderBusca = responder;
        }),
    );
    renderizarRegistro(buscarCliente);
    const camposCliente = ROTULOS_CLIENTE.map((rotulo) => screen.getByLabelText(rotulo));

    for (const campo of camposCliente) expect(campo).toHaveAttribute("readonly");
    expect(screen.getByText("Preencha o CPF ou CNPJ para liberar os dados do cliente.")).toBeInTheDocument();
    await usuario.type(camposCliente[0], "Maria");
    expect(camposCliente[0]).toHaveValue("");

    await usuario.type(screen.getByLabelText("CPF ou CNPJ"), "52998224725");
    expect(buscarCliente).toHaveBeenCalledWith("52998224725");
    expect(screen.queryByText(/Preencha o CPF ou CNPJ para liberar/)).not.toBeInTheDocument();
    // Enquanto a busca não volta, continua bloqueado: a resposta pode trocar os dados.
    for (const campo of camposCliente) expect(campo).toHaveAttribute("readonly");

    await act(async () => responderBusca(null));
    for (const campo of camposCliente) expect(campo).not.toHaveAttribute("readonly");
    await usuario.type(camposCliente[0], "Maria Souza");
    expect(camposCliente[0]).toHaveValue("Maria Souza");
  });

  it("corrigir um dígito do documento bloqueia até ele ficar completo de novo, sem buscar outra vez nem apagar o que foi editado", async () => {
    const usuario = userEvent.setup();
    const { buscarCliente } = renderizarRegistro(vi.fn<BuscarCliente>(async () => CLIENTE_CADASTRADO));
    const cpfCnpj = screen.getByLabelText("CPF ou CNPJ");
    const nome = screen.getByLabelText("Nome ou razão social");

    await usuario.type(cpfCnpj, "52998224725");
    await screen.findByText(/Cliente já cadastrado/);
    await usuario.clear(nome);
    await usuario.type(nome, "João da Silva Ltda");

    await usuario.type(cpfCnpj, "{Backspace}");
    expect(nome).toHaveAttribute("readonly");
    await usuario.type(cpfCnpj, "5");

    expect(nome).not.toHaveAttribute("readonly");
    expect(nome).toHaveValue("João da Silva Ltda");
    expect(buscarCliente).toHaveBeenCalledOnce();
  });

  it("documento digitado antes de a página carregar é lido quando ela fica pronta, e libera os dados", async () => {
    const buscarCliente = vi.fn<BuscarCliente>(async () => null);
    // Roda antes do formulário ficar pronto: faz o papel de quem digita com a página ainda carregando.
    function ComDocumentoDigitadoAntes() {
      useLayoutEffect(() => {
        (document.getElementById("os-cpf-cnpj") as HTMLInputElement).value = "529.982.247-25";
      }, []);
      return (
        <FormularioOrdemServico acao={vi.fn<Acao>()} modo="registrar" opcoes={OPCOES} buscarCliente={buscarCliente} />
      );
    }
    render(<ComDocumentoDigitadoAntes />);

    await vi.waitFor(() =>
      expect(screen.getByLabelText("Nome ou razão social")).not.toHaveAttribute("readonly"),
    );
    expect(buscarCliente).toHaveBeenCalledWith("52998224725");
    expect(screen.queryByText(/Preencha o CPF ou CNPJ para liberar/)).not.toBeInTheDocument();
  });

  it("no Editar, o que foi digitado antes de a página carregar não volta ao valor antigo quando a tela é redesenhada", async () => {
    const usuario = userEvent.setup();
    // Roda antes do formulário ficar pronto: faz o papel de quem digita com a página ainda carregando.
    function ComDigitacaoAntes() {
      useLayoutEffect(() => {
        (document.getElementById("os-nome") as HTMLInputElement).value = "João da Silva Topografia";
        (document.getElementById("os-prazo") as HTMLInputElement).value = "30";
      }, []);
      return (
        <FormularioOrdemServico
          acao={vi.fn<Acao>()}
          modo="editar"
          opcoes={OPCOES}
          buscarCliente={vi.fn<BuscarCliente>()}
          valoresSalvos={OS_SALVA}
        />
      );
    }
    render(<ComDigitacaoAntes />);

    // Mudar o e-mail redesenha a tela.
    await usuario.type(screen.getByLabelText(/E-mail/), "a");

    expect(screen.getByLabelText("Nome ou razão social")).toHaveValue("João da Silva Topografia");
    expect(screen.getByLabelText(/Prazo/)).toHaveValue("30");
    expect(screen.getByText(/Data-limite/)).toHaveTextContent("13/01/2027");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
  });

  it("no Editar, já começam liberados, e voltam a bloquear se o documento ficar incompleto", async () => {
    const usuario = userEvent.setup();
    render(
      <FormularioOrdemServico
        acao={vi.fn<Acao>()}
        modo="editar"
        opcoes={OPCOES}
        buscarCliente={vi.fn<BuscarCliente>()}
        valoresSalvos={OS_SALVA}
      />,
    );

    for (const rotulo of ROTULOS_CLIENTE) expect(screen.getByLabelText(rotulo)).not.toHaveAttribute("readonly");
    expect(screen.queryByText(/Preencha o CPF ou CNPJ para liberar/)).not.toBeInTheDocument();

    await usuario.type(screen.getByLabelText("CPF ou CNPJ"), "{Backspace}");
    expect(screen.getByLabelText("Nome ou razão social")).toHaveAttribute("readonly");
    expect(screen.getByText("Preencha o CPF ou CNPJ para liberar os dados do cliente.")).toBeInTheDocument();
  });

  it("no Editar, trocar para um documento sem cadastro apaga os dados do cliente da OS, e voltar ao dele os traz do cadastro", async () => {
    const usuario = userEvent.setup();
    const buscarCliente = vi.fn<BuscarCliente>(async (documento) => (documento === "52998224725" ? CLIENTE_CADASTRADO : null));
    render(
      <FormularioOrdemServico
        acao={vi.fn<Acao>()}
        modo="editar"
        opcoes={OPCOES}
        buscarCliente={buscarCliente}
        valoresSalvos={OS_SALVA}
      />,
    );
    const cpfCnpj = screen.getByLabelText("CPF ou CNPJ");
    // Abrir o Editar não mostra o aviso de cliente achado pela busca.
    expect(screen.queryByText(/Cliente já cadastrado/)).not.toBeInTheDocument();

    await usuario.clear(cpfCnpj);
    await usuario.type(cpfCnpj, "11.222.333/0001-81");
    await vi.waitFor(() => expect(screen.getByLabelText("Nome ou razão social")).not.toHaveAttribute("readonly"));
    for (const rotulo of ROTULOS_CLIENTE) expect(screen.getByLabelText(rotulo)).toHaveValue("");

    // Daí em diante vale a regra do Registrar: o que foi digitado à mão não é apagado ao trocar o documento.
    await usuario.type(screen.getByLabelText("Nome ou razão social"), "Empresa Nova");
    await usuario.clear(cpfCnpj);
    await usuario.type(cpfCnpj, "11.444.777/0001-61");
    await vi.waitFor(() => expect(buscarCliente).toHaveBeenLastCalledWith("11444777000161"));
    expect(screen.getByLabelText("Nome ou razão social")).toHaveValue("Empresa Nova");

    await usuario.clear(cpfCnpj);
    await usuario.type(cpfCnpj, "529.982.247-25");
    await screen.findByText(/Cliente já cadastrado/);
    expect(screen.getByLabelText("Nome ou razão social")).toHaveValue("João da Silva");
  });
});

describe("FormularioOrdemServico — cadastros que faltam", () => {
  it("sem tipos de serviço nem categorias de equipamento, avisa e leva ao cadastro em outra aba", () => {
    renderizarRegistroSemOpcoes();

    expect(screen.getByLabelText("Tipo de serviço")).toBeDisabled();
    expect(screen.getByLabelText("Tipo de serviço")).toHaveAccessibleDescription(/Nenhum tipo de serviço cadastrado\./);
    const linkTipos = screen.getByRole("link", { name: "Opções → Tipos de serviço" });
    expect(linkTipos).toHaveAttribute("href", "/admin/opcoes/tipos-servico/registrar");
    expect(linkTipos).toHaveAttribute("target", "_blank");

    expect(screen.getByText(/Nenhuma categoria de equipamento cadastrada\./)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Opções → Categorias de equipamento" })).toHaveAttribute(
      "href",
      "/admin/opcoes/categorias-equipamento/registrar",
    );
  });

  it("com as opções cadastradas, não mostra aviso", () => {
    renderizarRegistro();
    expect(screen.queryByText(/cadastrad[oa]\. Cadastre em/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Tipo de serviço")).toBeEnabled();
  });
});

describe("FormularioOrdemServico — equipamentos", () => {
  it("só mostra e envia os adicionados, na ordem da lista de opções, e quem foi adicionado sai do select", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async () => ({ situacao: "inicial", erros: {}, valores: {} }));
    renderizarRegistro(undefined, acao);

    expect(equipamentosAdicionados()).toEqual([]);
    expect(screen.getByRole("button", { name: "+ Adicionar equipamento" })).toBeDisabled();

    await adicionarEquipamento(usuario, "GNSS");
    await adicionarEquipamento(usuario, "Drone");
    expect(equipamentosAdicionados()).toEqual(["Drone", "GNSS"]);
    expect(opcoesDoEquipamento()).toEqual(["Selecione", "Estação Total"]);
    // Depois de adicionar, o select volta para "Selecione" e o botão espera outra escolha.
    expect(screen.getByLabelText("Equipamento")).toHaveValue("");
    expect(screen.getByRole("button", { name: "+ Adicionar equipamento" })).toBeDisabled();

    await usuario.click(screen.getByRole("button", { name: "Remover Drone" }));
    expect(equipamentosAdicionados()).toEqual(["GNSS"]);
    expect(opcoesDoEquipamento()).toEqual(["Selecione", "Drone", "Estação Total"]);

    // A escolha no select, sem adicionar, não é enviada.
    await usuario.selectOptions(screen.getByLabelText("Equipamento"), "Estação Total");
    await salvarEAguardarResposta(usuario, acao);
    expect(acao.mock.calls[0][1].getAll("equipamentos")).toEqual(["4"]);
  });

  it("cada adicionado tem a caixa vazia, que marca e desmarca sem remover e não é enviada", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async () => ({ situacao: "inicial", erros: {}, valores: {} }));
    renderizarRegistro(undefined, acao);
    await adicionarEquipamento(usuario, "GNSS");

    const lista = screen.getByRole("list", { name: "Equipamentos adicionados" });
    const caixa = within(lista).getByRole("checkbox", { name: "GNSS" });
    expect(caixa).not.toBeChecked();
    await usuario.click(caixa);
    expect(caixa).toBeChecked();
    await usuario.click(caixa);
    expect(caixa).not.toBeChecked();
    await usuario.click(caixa);
    expect(equipamentosAdicionados()).toEqual(["GNSS"]);

    await salvarEAguardarResposta(usuario, acao);
    expect([...acao.mock.calls[0][1].keys()].filter((campo) => campo === "equipamentos")).toHaveLength(1);
  });

  it("no Editar, marcar a caixa de um equipamento não libera o Salvar", async () => {
    const usuario = userEvent.setup();
    render(
      <FormularioOrdemServico
        acao={vi.fn<Acao>()}
        modo="editar"
        opcoes={OPCOES}
        buscarCliente={vi.fn<BuscarCliente>()}
        valoresSalvos={OS_SALVA}
      />,
    );
    const salvar = screen.getByRole("button", { name: "Salvar" });

    await usuario.click(screen.getByRole("checkbox", { name: "Drone" }));
    expect(screen.getByRole("checkbox", { name: "Drone" })).toBeChecked();
    expect(salvar).toBeDisabled();
  });

  it("no Editar, tirar e pôr de novo o mesmo equipamento não conta como alteração", async () => {
    const usuario = userEvent.setup();
    render(
      <FormularioOrdemServico
        acao={vi.fn<Acao>()}
        modo="editar"
        opcoes={OPCOES}
        buscarCliente={vi.fn<BuscarCliente>()}
        valoresSalvos={OS_SALVA}
      />,
    );
    const salvar = screen.getByRole("button", { name: "Salvar" });

    await usuario.click(screen.getByRole("button", { name: "Remover Drone" }));
    await vi.waitFor(() => expect(salvar).toBeEnabled());
    await adicionarEquipamento(usuario, "Drone");
    await vi.waitFor(() => expect(salvar).toBeDisabled());
  });
});

describe("FormularioOrdemServico — equipes", () => {
  function campoEquipe(numero: number) {
    return screen.getByLabelText(`Equipe ${numero}`);
  }

  it("começa com uma equipe; adiciona outra só com a última preenchida, remove qualquer uma e envia todas", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async () => ({ situacao: "inicial", erros: {}, valores: {} }));
    renderizarRegistro(undefined, acao);
    const adicionar = screen.getByRole("button", { name: "+ Adicionar equipe" });

    // Com um campo só não há o que remover.
    expect(screen.queryByRole("button", { name: /^Remover equipe/ })).not.toBeInTheDocument();
    expect(adicionar).toBeDisabled();

    await usuario.type(campoEquipe(1), "João e Pedro");
    await usuario.click(adicionar);
    expect(campoEquipe(2)).toHaveValue("");
    expect(adicionar).toBeDisabled();
    await usuario.type(campoEquipe(2), "Ana");
    await usuario.click(adicionar);
    await usuario.type(campoEquipe(3), "Paulo");

    // Removida a do meio, as seguintes sobem e são renumeradas.
    await usuario.click(screen.getByRole("button", { name: "Remover equipe 2" }));
    expect(campoEquipe(2)).toHaveValue("Paulo");
    expect(screen.queryByLabelText("Equipe 3")).not.toBeInTheDocument();

    await salvarEAguardarResposta(usuario, acao);
    expect(acao.mock.calls[0][1].getAll("equipe")).toEqual(["João e Pedro", "Paulo"]);
  });

  it("mostra o erro de equipe em branco no campo dela, e o do limite embaixo das equipes, mantendo o digitado", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) => ({
      situacao: "erro",
      erros: { "equipe.1": "Preencha a equipe ou remova o campo.", equipe: "As equipes juntas passam de 150 caracteres." },
      valores: valoresEnviados(formulario),
    }));
    renderizarRegistro(undefined, acao);

    await usuario.type(campoEquipe(1), "João e Pedro");
    await usuario.click(screen.getByRole("button", { name: "+ Adicionar equipe" }));
    await salvarEAguardarResposta(usuario, acao);

    expect(campoEquipe(2)).toHaveAccessibleDescription("Preencha a equipe ou remova o campo.");
    expect(campoEquipe(1)).not.toHaveAttribute("aria-invalid");
    expect(screen.getByRole("group", { name: "Equipes" })).toHaveAccessibleDescription(
      "As equipes juntas passam de 150 caracteres.",
    );
    expect(campoEquipe(1)).toHaveValue("João e Pedro");
  });

  it("no Editar, mostra cada equipe gravada no seu campo; acrescentar uma libera o Salvar e removê-la bloqueia de novo", async () => {
    const usuario = userEvent.setup();
    render(
      <FormularioOrdemServico
        acao={vi.fn<Acao>()}
        modo="editar"
        opcoes={OPCOES}
        buscarCliente={vi.fn<BuscarCliente>()}
        valoresSalvos={{ ...OS_SALVA, equipe: "João e Pedro\nAna" }}
      />,
    );
    const salvar = screen.getByRole("button", { name: "Salvar" });

    expect(campoEquipe(1)).toHaveValue("João e Pedro");
    expect(campoEquipe(2)).toHaveValue("Ana");
    expect(salvar).toBeDisabled();

    await usuario.click(screen.getByRole("button", { name: "+ Adicionar equipe" }));
    await vi.waitFor(() => expect(salvar).toBeEnabled());
    await usuario.click(screen.getByRole("button", { name: "Remover equipe 3" }));
    await vi.waitFor(() => expect(salvar).toBeDisabled());
  });

  it("equipe digitada antes de a página carregar é lida quando ela fica pronta, e libera o Adicionar", async () => {
    // Roda antes do formulário ficar pronto: faz o papel de quem digita com a página ainda carregando.
    function ComEquipeDigitadaAntes() {
      useLayoutEffect(() => {
        (document.querySelector('input[name="equipe"]') as HTMLInputElement).value = "João e Pedro";
      }, []);
      return <FormularioOrdemServico acao={vi.fn<Acao>()} modo="registrar" opcoes={OPCOES} buscarCliente={vi.fn<BuscarCliente>()} />;
    }
    render(<ComEquipeDigitadaAntes />);

    await vi.waitFor(() => expect(screen.getByRole("button", { name: "+ Adicionar equipe" })).toBeEnabled());
    expect(campoEquipe(1)).toHaveValue("João e Pedro");
  });
});

describe("FormularioOrdemServico — prazo", () => {
  it("mostra a data-limite (dias corridos) só com a data e o prazo preenchidos certo", async () => {
    const usuario = userEvent.setup();
    renderizarRegistro();

    await usuario.type(screen.getByLabelText("Data de início"), "2026-12-14");
    expect(screen.queryByText(/Data-limite/)).not.toBeInTheDocument();

    await usuario.type(screen.getByLabelText(/Prazo/), "20");
    expect(screen.getByText(/Data-limite/)).toHaveTextContent("Data-limite: 03/01/2027");

    await usuario.clear(screen.getByLabelText(/Prazo/));
    await usuario.type(screen.getByLabelText(/Prazo/), "0");
    expect(screen.queryByText(/Data-limite/)).not.toBeInTheDocument();
  });
});

describe("FormularioOrdemServico — envio", () => {
  it("mostra os erros nos campos certos e mantém tudo o que foi digitado, inclusive os equipamentos adicionados", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) => ({
      situacao: "erro",
      erros: { cep: "Informe o CEP com 8 números.", tipoServicoId: "Selecione uma opção." },
      valores: valoresEnviados(formulario),
    }));
    renderizarRegistro(undefined, acao);

    await usuario.type(screen.getByLabelText("Bairro / localidade"), "Centro");
    await usuario.selectOptions(screen.getByLabelText("UF"), "PR");
    await usuario.type(screen.getByLabelText("CEP"), "800");
    await adicionarEquipamento(usuario, "GNSS");
    await adicionarEquipamento(usuario, "Drone");
    await usuario.type(screen.getByLabelText(/Prazo/), "20");
    await salvarEAguardarResposta(usuario, acao);

    expect(valoresEnviados(acao.mock.calls[0][1])).toMatchObject({ uf: "PR", cep: "800", equipamentos: "1,4" });
    expect(screen.getByText("Informe o CEP com 8 números.")).toBeInTheDocument();
    expect(screen.getByLabelText("CEP")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Tipo de serviço")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Bairro / localidade")).toHaveValue("Centro");
    expect(screen.getByLabelText("UF")).toHaveValue("PR");
    expect(equipamentosAdicionados()).toEqual(["Drone", "GNSS"]);
    expect(opcoesDoEquipamento()).toEqual(["Selecione", "Estação Total"]);
    expect(screen.getByLabelText(/Prazo/)).toHaveValue("20");
  });

  it("mostra o erro de equipamentos ligado ao grupo de equipamentos", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) => ({
      situacao: "erro",
      erros: { equipamentos: "Adicione pelo menos um equipamento." },
      valores: valoresEnviados(formulario),
    }));
    renderizarRegistro(undefined, acao);

    await salvarEAguardarResposta(usuario, acao);

    expect(screen.getByRole("group", { name: "Equipamentos" })).toHaveAccessibleDescription(
      "Adicione pelo menos um equipamento.",
    );
  });

  it("no Editar mostra a OS gravada e envia o número dela", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) => ({
      situacao: "sucesso",
      mensagem: "Edição concluída.",
      erros: {},
      valores: valoresEnviados(formulario),
    }));
    const buscarCliente = vi.fn<BuscarCliente>();
    render(
      <FormularioOrdemServico
        acao={acao}
        modo="editar"
        opcoes={OPCOES}
        buscarCliente={buscarCliente}
        valoresSalvos={OS_SALVA}
      />,
    );

    expect(screen.getByLabelText("CPF ou CNPJ")).toHaveValue("529.982.247-25");
    expect(screen.getByLabelText("Nome ou razão social")).toHaveValue("João da Silva");
    expect(screen.getByLabelText("Tipo de serviço")).toHaveValue("2");
    expect(equipamentosAdicionados()).toEqual(["Drone", "GNSS"]);
    expect(screen.getByLabelText("Data de início")).toHaveValue("2026-12-14");
    expect(screen.getByText(/Data-limite/)).toHaveTextContent("03/01/2027");

    // O documento da própria OS não é procurado de novo ao passar pelo campo.
    await usuario.click(screen.getByLabelText("CPF ou CNPJ"));
    await usuario.tab();
    expect(buscarCliente).not.toHaveBeenCalled();

    // Sem alteração não há o que salvar; mudar a equipe libera o Salvar.
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    await usuario.clear(screen.getByLabelText("Equipe 1"));
    await usuario.type(screen.getByLabelText("Equipe 1"), "João, Pedro e Ana");
    await salvarEAguardarResposta(usuario, acao);
    // Os equipamentos vão na ordem da lista de opções.
    expect(valoresEnviados(acao.mock.calls[0][1])).toEqual({ ...OS_SALVA, equipe: "João, Pedro e Ana", equipamentos: "1,4" });
    expect(screen.getByText("Edição concluída.")).toBeInTheDocument();
  });
});
