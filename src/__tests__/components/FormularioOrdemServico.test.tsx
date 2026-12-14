import { act, render, screen } from "@testing-library/react";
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
  };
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
  it("mostra os erros nos campos certos e mantém tudo o que foi digitado, inclusive os equipamentos marcados", async () => {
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
    await usuario.click(screen.getByLabelText("GNSS"));
    await usuario.click(screen.getByLabelText("Drone"));
    await usuario.type(screen.getByLabelText(/Prazo/), "20");
    await salvarEAguardarResposta(usuario, acao);

    expect(valoresEnviados(acao.mock.calls[0][1])).toMatchObject({ uf: "PR", cep: "800", equipamentos: "1,4" });
    expect(screen.getByText("Informe o CEP com 8 números.")).toBeInTheDocument();
    expect(screen.getByLabelText("CEP")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Tipo de serviço")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Bairro / localidade")).toHaveValue("Centro");
    expect(screen.getByLabelText("UF")).toHaveValue("PR");
    expect(screen.getByLabelText("GNSS")).toBeChecked();
    expect(screen.getByLabelText("Drone")).toBeChecked();
    expect(screen.getByLabelText("Estação Total")).not.toBeChecked();
    expect(screen.getByLabelText(/Prazo/)).toHaveValue("20");
  });

  it("mostra o erro de equipamentos ligado ao grupo de caixinhas", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) => ({
      situacao: "erro",
      erros: { equipamentos: "Marque pelo menos um equipamento." },
      valores: valoresEnviados(formulario),
    }));
    renderizarRegistro(undefined, acao);

    await salvarEAguardarResposta(usuario, acao);

    expect(screen.getByRole("group", { name: "Equipamentos" })).toHaveAccessibleDescription(
      "Marque pelo menos um equipamento.",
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
    expect(screen.getByLabelText("GNSS")).toBeChecked();
    expect(screen.getByLabelText("Drone")).toBeChecked();
    expect(screen.getByLabelText("Estação Total")).not.toBeChecked();
    expect(screen.getByLabelText("Data de início")).toHaveValue("2026-12-14");
    expect(screen.getByText(/Data-limite/)).toHaveTextContent("03/01/2027");

    // O documento da própria OS não é procurado de novo ao passar pelo campo.
    await usuario.click(screen.getByLabelText("CPF ou CNPJ"));
    await usuario.tab();
    expect(buscarCliente).not.toHaveBeenCalled();

    // Sem alteração não há o que salvar; mudar a equipe libera o Salvar.
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    await usuario.clear(screen.getByLabelText("Equipe"));
    await usuario.type(screen.getByLabelText("Equipe"), "João, Pedro e Ana");
    await salvarEAguardarResposta(usuario, acao);
    // Os equipamentos vão na ordem da tela.
    expect(valoresEnviados(acao.mock.calls[0][1])).toEqual({ ...OS_SALVA, equipe: "João, Pedro e Ana", equipamentos: "1,4" });
    expect(screen.getByText("Edição concluída.")).toBeInTheDocument();
  });
});
