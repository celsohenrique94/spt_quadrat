import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import {
  buscarClientePorCpfCnpj,
  cancelarOrdemServico,
  concluirOrdemServico,
  salvarOrdemServico,
} from "@/app/admin/ordens-servico/acoes";
import { ESTADO_INICIAL_FORMULARIO as ESTADO_INICIAL, MENSAGENS_FALHA } from "@/lib/estadoFormulario";
import { MENSAGENS } from "@/lib/validacoes";
import { sairDoLogin } from "@/__tests__/loginSimulado";

const { transacaoSimulada, prismaSimulado, refreshSimulado, updateTagSimulado, redirectSimulado } = vi.hoisted(() => {
  const transacaoSimulada = {
    cliente: { upsert: vi.fn() },
    endereco: { upsert: vi.fn() },
    ordemServico: { create: vi.fn(), update: vi.fn(), findUnique: vi.fn() },
  };
  return {
    transacaoSimulada,
    // A transação roda a função com o cliente simulado; se ela lançar erro, o erro sai do $transaction.
    prismaSimulado: {
      $transaction: vi.fn((funcao: (transacao: typeof transacaoSimulada) => unknown) => funcao(transacaoSimulada)),
      cliente: { findUnique: vi.fn() },
    },
    refreshSimulado: vi.fn(),
    updateTagSimulado: vi.fn(),
    // Como o de verdade, o redirect interrompe a ação lançando um aviso.
    redirectSimulado: vi.fn((caminho: string) => {
      throw new Error(`redirect para ${caminho}`);
    }),
  };
});

vi.mock("@/lib/prisma", () => ({ prisma: prismaSimulado }));
vi.mock("next/cache", () => ({ refresh: refreshSimulado, updateTag: updateTagSimulado }));
vi.mock("next/navigation", () => ({ redirect: redirectSimulado }));

const ORDEM_DIGITADA = {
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
  equipe: "João e Pedro",
  dataInicio: "2026-12-14",
  prazoDias: "20",
  descricao: "Levantamento do lote 4.",
  observacao: "",
};

function formulario(campos: Record<string, string>, equipamentos: string[] = ["4", "1"]) {
  const dados = new FormData();
  for (const [campo, valor] of Object.entries(campos)) dados.append(campo, valor);
  for (const equipamento of equipamentos) dados.append("equipamentos", equipamento);
  return dados;
}

function erroDoBanco(codigo: string, constraint?: string) {
  return new Prisma.PrismaClientKnownRequestError("recusado pelo banco", {
    code: codigo,
    clientVersion: "7.10.1",
    meta: constraint ? { driverAdapterError: { cause: { constraint: { index: constraint } } } } : undefined,
  });
}

const DADOS_ORDEM = {
  tipoServicoId: 2,
  equipe: "João e Pedro",
  dataInicio: new Date("2026-12-14T00:00:00Z"),
  prazoDias: 20,
  descricao: "Levantamento do lote 4.",
  observacao: null,
  clienteId: 5,
  enderecoId: 8,
};

beforeEach(() => {
  vi.clearAllMocks();
  transacaoSimulada.cliente.upsert.mockResolvedValue({ id: 5 });
  transacaoSimulada.endereco.upsert.mockResolvedValue({ id: 8 });
  transacaoSimulada.ordemServico.create.mockResolvedValue({ id: 37 });
  transacaoSimulada.ordemServico.findUnique.mockResolvedValue({ situacao: "EM_ANDAMENTO" });
});

describe("salvarOrdemServico — registrar", () => {
  it("grava cliente, endereço, OS e equipamentos numa transação e abre a página da OS nova", async () => {
    await expect(salvarOrdemServico("registrar", ESTADO_INICIAL, formulario(ORDEM_DIGITADA))).rejects.toThrow(
      "redirect para /admin/ordens-servico/37",
    );

    expect(prismaSimulado.$transaction).toHaveBeenCalledOnce();
    // O cliente é achado pelo CPF/CNPJ; os outros dados são atualizados se ele já existir.
    expect(transacaoSimulada.cliente.upsert).toHaveBeenCalledWith({
      where: { cpfCnpj: "52998224725" },
      create: { cpfCnpj: "52998224725", nome: "João da Silva", contato: null, telefone: "41999998888", email: null },
      update: { nome: "João da Silva", contato: null, telefone: "41999998888", email: null },
      select: { id: true },
    });
    // O endereço existente é reaproveitado sem ser alterado.
    expect(transacaoSimulada.endereco.upsert).toHaveBeenCalledWith({
      where: { enderecoPadronizado: "rua xv, 100|centro|curitiba|pr|80020000" },
      create: {
        endereco: "Rua XV, 100",
        bairro: "Centro",
        cidade: "Curitiba",
        uf: "PR",
        cep: "80020000",
        enderecoPadronizado: "rua xv, 100|centro|curitiba|pr|80020000",
      },
      update: {},
      select: { id: true },
    });
    expect(transacaoSimulada.ordemServico.create).toHaveBeenCalledWith({
      data: {
        ...DADOS_ORDEM,
        equipamentos: { create: [{ categoriaEquipamentoId: 4 }, { categoriaEquipamentoId: 1 }] },
      },
      select: { id: true },
    });
    expect(redirectSimulado).toHaveBeenCalledOnce();
    expect(refreshSimulado).toHaveBeenCalledOnce();
    // As OS não aparecem em nenhuma página de consulta.
    expect(updateTagSimulado).not.toHaveBeenCalled();
  });

  it("não grava dado inválido, mostra todos os erros e devolve o digitado, com os equipamentos juntos", async () => {
    const estado = await salvarOrdemServico(
      "registrar",
      ESTADO_INICIAL,
      formulario({ ...ORDEM_DIGITADA, cpfCnpj: "529.982.247-26", cep: "800" }, ["4", "1"]),
    );

    expect(prismaSimulado.$transaction).not.toHaveBeenCalled();
    expect(estado).toEqual({
      situacao: "erro",
      erros: { cpfCnpj: MENSAGENS.cpfCnpjInvalido, cep: MENSAGENS.cepInvalido },
      valores: { ...ORDEM_DIGITADA, cpfCnpj: "529.982.247-26", cep: "800", equipamentos: "4,1" },
    });
    expect(refreshSimulado).not.toHaveBeenCalled();
  });

  it("grava várias equipes na mesma coluna, uma por linha", async () => {
    const dados = formulario(ORDEM_DIGITADA);
    dados.append("equipe", "Ana e Paulo");

    await expect(salvarOrdemServico("registrar", ESTADO_INICIAL, dados)).rejects.toThrow("redirect");

    expect(transacaoSimulada.ordemServico.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ equipe: "João e Pedro\nAna e Paulo" }) }),
    );
  });

  it("equipe em branco aponta o campo dela e devolve todas as equipes digitadas, inclusive a vazia", async () => {
    const dados = formulario(ORDEM_DIGITADA);
    dados.append("equipe", "  ");

    const estado = await salvarOrdemServico("registrar", ESTADO_INICIAL, dados);

    expect(prismaSimulado.$transaction).not.toHaveBeenCalled();
    expect(estado.erros).toEqual({ "equipe.1": MENSAGENS.equipeEmBranco });
    expect(estado.valores?.equipe).toBe("João e Pedro\n  ");
  });

  it("exige pelo menos um equipamento", async () => {
    const estado = await salvarOrdemServico("registrar", ESTADO_INICIAL, formulario(ORDEM_DIGITADA, []));

    expect(estado.erros).toEqual({ equipamentos: MENSAGENS.semEquipamentos });
    expect(prismaSimulado.$transaction).not.toHaveBeenCalled();
  });

  it.each([
    ["fk_ordens_servico_tipo_servico", "tipoServicoId"],
    ["fk_ordens_servico_equipamentos_categoria_equipamento", "equipamentos"],
  ])("quando a opção escolhida deixou de existir (%s), aponta o campo %s", async (constraint, campo) => {
    transacaoSimulada.ordemServico.create.mockRejectedValueOnce(erroDoBanco("P2003", constraint));

    const estado = await salvarOrdemServico("registrar", ESTADO_INICIAL, formulario(ORDEM_DIGITADA));

    expect(estado.erros).toEqual({ [campo]: MENSAGENS.selecione });
    expect(refreshSimulado).not.toHaveBeenCalled();
  });

  it("quando o banco falha de um jeito que não sabe apontar, avisa na tela, mantém o digitado e registra o detalhe", async () => {
    const registroErro = vi.spyOn(console, "error").mockImplementation(() => {});
    const erro = new Error("conexão perdida");
    transacaoSimulada.cliente.upsert.mockRejectedValueOnce(erro);

    const estado = await salvarOrdemServico("registrar", ESTADO_INICIAL, formulario(ORDEM_DIGITADA));

    expect(estado).toEqual({
      situacao: "erro",
      mensagem: MENSAGENS_FALHA.salvar,
      erros: {},
      valores: { ...ORDEM_DIGITADA, equipamentos: "4,1" },
    });
    expect(registroErro).toHaveBeenCalledWith(expect.any(String), erro);
    registroErro.mockRestore();
  });
});

describe("salvarOrdemServico — editar", () => {
  it("edita a OS em andamento, troca os equipamentos e mantém os valores na tela", async () => {
    const estado = await salvarOrdemServico("editar", ESTADO_INICIAL, formulario({ id: "37", ...ORDEM_DIGITADA }, ["1"]));

    expect(transacaoSimulada.ordemServico.findUnique).toHaveBeenCalledWith({ where: { id: 37 }, select: { situacao: true } });
    // A situação no filtro impede editar uma OS finalizada no meio do caminho.
    expect(transacaoSimulada.ordemServico.update).toHaveBeenCalledWith({
      where: { id: 37, situacao: "EM_ANDAMENTO" },
      data: { ...DADOS_ORDEM, equipamentos: { deleteMany: {}, create: [{ categoriaEquipamentoId: 1 }] } },
    });
    expect(transacaoSimulada.ordemServico.create).not.toHaveBeenCalled();
    // A edição continua na mesma tela.
    expect(redirectSimulado).not.toHaveBeenCalled();
    expect(estado).toEqual({
      situacao: "sucesso",
      mensagem: "Edição concluída.",
      erros: {},
      valores: { id: "37", ...ORDEM_DIGITADA, equipamentos: "1" },
    });
  });

  it("não edita OS concluída ou cancelada", async () => {
    for (const situacao of ["CONCLUIDA", "CANCELADA"]) {
      transacaoSimulada.ordemServico.findUnique.mockResolvedValueOnce({ situacao });

      const estado = await salvarOrdemServico("editar", ESTADO_INICIAL, formulario({ id: "37", ...ORDEM_DIGITADA }));

      expect(estado).toMatchObject({ situacao: "erro", mensagem: MENSAGENS_FALHA.ordemFinalizada });
    }
    expect(transacaoSimulada.ordemServico.update).not.toHaveBeenCalled();
    expect(refreshSimulado).not.toHaveBeenCalled();
  });

  it("avisa quando a OS foi finalizada entre a conferência e a gravação", async () => {
    transacaoSimulada.ordemServico.update.mockRejectedValueOnce(erroDoBanco("P2025"));

    const estado = await salvarOrdemServico("editar", ESTADO_INICIAL, formulario({ id: "37", ...ORDEM_DIGITADA }));

    expect(estado).toMatchObject({ situacao: "erro", mensagem: MENSAGENS_FALHA.ordemFinalizada });
  });

  it("exige uma OS escolhida que exista", async () => {
    const semEscolha = await salvarOrdemServico("editar", ESTADO_INICIAL, formulario({ id: "", ...ORDEM_DIGITADA }));
    expect(semEscolha.erros).toEqual({ id: MENSAGENS.selecione });
    expect(prismaSimulado.$transaction).not.toHaveBeenCalled();

    transacaoSimulada.ordemServico.findUnique.mockResolvedValueOnce(null);
    const inexistente = await salvarOrdemServico("editar", ESTADO_INICIAL, formulario({ id: "99", ...ORDEM_DIGITADA }));
    expect(inexistente.erros).toEqual({ id: MENSAGENS.selecione });
    expect(transacaoSimulada.ordemServico.update).not.toHaveBeenCalled();
  });
});

// A OS como o banco a devolve para montar a cópia final.
const ORDEM_GRAVADA = {
  id: 37,
  situacao: "EM_ANDAMENTO",
  dataInicio: new Date("2026-12-14T00:00:00Z"),
  prazoDias: 20,
  equipe: "João e Pedro",
  descricao: "Levantamento do lote 4.",
  observacao: null,
  cliente: { id: 5, cpfCnpj: "52998224725", nome: "João da Silva", contato: null, telefone: "41999998888", email: null },
  endereco: { id: 8, endereco: "Rua XV, 100", bairro: "Centro", cidade: "Curitiba", uf: "PR", cep: "80020000", enderecoPadronizado: "x" },
  tipoServico: { nome: "Topografia" },
  equipamentos: [{ categoriaEquipamento: { nome: "GNSS" } }],
};

const COPIA_ESPERADA = {
  numero: 37,
  dataInicio: "2026-12-14",
  prazoDias: 20,
  equipe: "João e Pedro",
  descricao: "Levantamento do lote 4.",
  observacao: null,
  cliente: { cpfCnpj: "52998224725", nome: "João da Silva", contato: null, telefone: "41999998888", email: null },
  endereco: { endereco: "Rua XV, 100", bairro: "Centro", cidade: "Curitiba", uf: "PR", cep: "80020000" },
  tipoServico: "Topografia",
  equipamentos: ["GNSS"],
};

function formularioFinalizacao(campos: Record<string, string>) {
  return formulario(campos, []);
}

describe("concluirOrdemServico", () => {
  beforeEach(() => {
    transacaoSimulada.ordemServico.findUnique.mockResolvedValue(ORDEM_GRAVADA);
  });

  it("com o número certo e o tempo de serviço, conclui e grava a cópia final", async () => {
    const estado = await concluirOrdemServico(
      37,
      ESTADO_INICIAL,
      formularioFinalizacao({ numeroConfirmado: "37", tempoServicoDias: "15" }),
    );

    expect(transacaoSimulada.ordemServico.update).toHaveBeenCalledWith({
      where: { id: 37, situacao: "EM_ANDAMENTO" },
      data: {
        situacao: "CONCLUIDA",
        tempoServicoDias: 15,
        copiaFinal: { ...COPIA_ESPERADA, situacao: "CONCLUIDA", tempoServicoDias: 15 },
      },
    });
    expect(estado).toEqual({ situacao: "sucesso", mensagem: "OS concluída.", erros: {}, valores: {} });
    expect(refreshSimulado).toHaveBeenCalledOnce();
  });

  it("com o número errado ou sem o tempo, não toca no banco", async () => {
    const estado = await concluirOrdemServico(37, ESTADO_INICIAL, formularioFinalizacao({ numeroConfirmado: "36", tempoServicoDias: "" }));

    expect(estado).toEqual({
      situacao: "erro",
      erros: { numeroConfirmado: MENSAGENS.numeroNaoConfere, tempoServicoDias: MENSAGENS.preencha },
      valores: { numeroConfirmado: "36", tempoServicoDias: "" },
    });
    expect(prismaSimulado.$transaction).not.toHaveBeenCalled();
  });

  it("não conclui OS já finalizada, nem a que foi finalizada no meio do caminho", async () => {
    transacaoSimulada.ordemServico.findUnique.mockResolvedValueOnce({ ...ORDEM_GRAVADA, situacao: "CANCELADA" });
    const jaFinalizada = await concluirOrdemServico(37, ESTADO_INICIAL, formularioFinalizacao({ numeroConfirmado: "37", tempoServicoDias: "15" }));
    expect(jaFinalizada).toMatchObject({ situacao: "erro", mensagem: MENSAGENS_FALHA.ordemFinalizada });
    expect(transacaoSimulada.ordemServico.update).not.toHaveBeenCalled();

    transacaoSimulada.ordemServico.update.mockRejectedValueOnce(erroDoBanco("P2025"));
    const noMeioDoCaminho = await concluirOrdemServico(37, ESTADO_INICIAL, formularioFinalizacao({ numeroConfirmado: "37", tempoServicoDias: "15" }));
    expect(noMeioDoCaminho).toMatchObject({ situacao: "erro", mensagem: MENSAGENS_FALHA.ordemFinalizada });
    expect(refreshSimulado).not.toHaveBeenCalled();
  });

  it("recusa número de OS inválido vindo de quem chama a ação direto", async () => {
    for (const numero of [0, -1, 1.5, Number.NaN, 40000]) {
      const estado = await concluirOrdemServico(numero, ESTADO_INICIAL, formularioFinalizacao({ numeroConfirmado: String(numero), tempoServicoDias: "15" }));
      expect(estado).toMatchObject({ situacao: "erro", mensagem: MENSAGENS_FALHA.salvar });
    }
    expect(prismaSimulado.$transaction).not.toHaveBeenCalled();
  });

  it("quando a OS não existe (só chamando a ação direto), mostra o aviso geral", async () => {
    transacaoSimulada.ordemServico.findUnique.mockResolvedValueOnce(null);
    const registroErro = vi.spyOn(console, "error").mockImplementation(() => {});

    const estado = await concluirOrdemServico(99, ESTADO_INICIAL, formularioFinalizacao({ numeroConfirmado: "99", tempoServicoDias: "15" }));

    expect(estado).toMatchObject({ situacao: "erro", mensagem: MENSAGENS_FALHA.salvar });
    registroErro.mockRestore();
  });
});

describe("cancelarOrdemServico", () => {
  it("com o número certo, cancela sem tempo de serviço e grava a cópia final", async () => {
    transacaoSimulada.ordemServico.findUnique.mockResolvedValue(ORDEM_GRAVADA);

    const estado = await cancelarOrdemServico(37, ESTADO_INICIAL, formularioFinalizacao({ numeroConfirmado: "37" }));

    expect(transacaoSimulada.ordemServico.update).toHaveBeenCalledWith({
      where: { id: 37, situacao: "EM_ANDAMENTO" },
      data: {
        situacao: "CANCELADA",
        tempoServicoDias: null,
        copiaFinal: { ...COPIA_ESPERADA, situacao: "CANCELADA", tempoServicoDias: null },
      },
    });
    expect(estado).toEqual({ situacao: "sucesso", mensagem: "OS cancelada.", erros: {}, valores: {} });
  });

  it("com o número errado, não toca no banco", async () => {
    const estado = await cancelarOrdemServico(37, ESTADO_INICIAL, formularioFinalizacao({ numeroConfirmado: "" }));

    expect(estado.erros).toEqual({ numeroConfirmado: MENSAGENS.preencha });
    expect(prismaSimulado.$transaction).not.toHaveBeenCalled();
  });
});

describe("buscarClientePorCpfCnpj", () => {
  it("devolve os dados do cliente já cadastrado, com o telefone formatado e os vazios como texto vazio", async () => {
    prismaSimulado.cliente.findUnique.mockResolvedValueOnce({
      nome: "João da Silva",
      contato: null,
      telefone: "41999998888",
      email: null,
    });

    const cliente = await buscarClientePorCpfCnpj("529.982.247-25");

    expect(prismaSimulado.cliente.findUnique).toHaveBeenCalledWith({
      where: { cpfCnpj: "52998224725" },
      select: { nome: true, contato: true, telefone: true, email: true },
    });
    expect(cliente).toEqual({ nome: "João da Silva", contato: "", telefone: "(41) 99999-8888", email: "" });
  });

  it("cliente novo: devolve null", async () => {
    prismaSimulado.cliente.findUnique.mockResolvedValueOnce(null);

    expect(await buscarClientePorCpfCnpj("52998224725")).toBeNull();
  });

  it("documento inválido não consulta o banco", async () => {
    expect(await buscarClientePorCpfCnpj("529.982.247-24")).toBeNull();
    expect(await buscarClientePorCpfCnpj("")).toBeNull();
    expect(prismaSimulado.cliente.findUnique).not.toHaveBeenCalled();
  });

  it("sem login não consulta o banco", async () => {
    sairDoLogin();

    expect(await buscarClientePorCpfCnpj("52998224725")).toBeNull();
    expect(prismaSimulado.cliente.findUnique).not.toHaveBeenCalled();
  });
});

describe("ordens de serviço — login", () => {
  it("quando a sessão terminou, nenhuma das ações grava, e o digitado volta para a tela", async () => {
    sairDoLogin();
    const salvar = await salvarOrdemServico("registrar", ESTADO_INICIAL, formulario(ORDEM_DIGITADA));
    sairDoLogin();
    const concluir = await concluirOrdemServico(37, ESTADO_INICIAL, formularioFinalizacao({ numeroConfirmado: "37", tempoServicoDias: "15" }));
    sairDoLogin();
    const cancelar = await cancelarOrdemServico(37, ESTADO_INICIAL, formularioFinalizacao({ numeroConfirmado: "37" }));

    expect(salvar).toEqual({
      situacao: "erro",
      mensagem: MENSAGENS_FALHA.sessaoEncerrada,
      erros: {},
      valores: { ...ORDEM_DIGITADA, equipamentos: "4,1" },
    });
    expect(concluir).toMatchObject({ mensagem: MENSAGENS_FALHA.sessaoEncerrada, valores: { numeroConfirmado: "37", tempoServicoDias: "15" } });
    expect(cancelar).toMatchObject({ mensagem: MENSAGENS_FALHA.sessaoEncerrada, valores: { numeroConfirmado: "37" } });
    expect(prismaSimulado.$transaction).not.toHaveBeenCalled();
  });
});
