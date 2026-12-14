import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { salvarProcedimento } from "@/app/admin/procedimentos/acoes";
import { MARCADORES_CACHE } from "@/lib/consulta";
import { ESTADO_INICIAL_FORMULARIO, MENSAGENS_FALHA } from "@/lib/estadoFormulario";
import { MENSAGENS } from "@/lib/validacoes";
import { sairDoLogin } from "@/__tests__/loginSimulado";

const { prismaSimulado, refreshSimulado, updateTagSimulado } = vi.hoisted(() => ({
  prismaSimulado: { procedimentoEquipamento: { create: vi.fn(), update: vi.fn() } },
  refreshSimulado: vi.fn(),
  updateTagSimulado: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaSimulado }));
vi.mock("next/cache", () => ({ refresh: refreshSimulado, updateTag: updateTagSimulado }));

const PROCEDIMENTO_DIGITADO = {
  categoriaEquipamentoId: "1",
  equipamentoId: "7",
  titulo: " Configuração   NTRIP ",
  descricao: "Conecta o receptor à rede de correção.",
  software: " LandStar 8 ",
  versaoSoftware: "",
  observacao: "",
  "passos.0.descricao": "Conectar o Bluetooth do coletor",
  "passos.0.linkFoto": "",
  "passos.0.linkVideo": " https://youtu.be/x ",
};

const PROCEDIMENTO_TRATADO = {
  equipamentoId: 7,
  titulo: "Configuração NTRIP",
  slug: "configuracao-ntrip",
  descricao: "Conecta o receptor à rede de correção.",
  software: "LandStar 8",
  versaoSoftware: null,
  passos: [{ descricao: "Conectar o Bluetooth do coletor", linkFoto: null, linkVideo: "https://youtu.be/x" }],
  observacao: null,
};

function formulario(campos: Record<string, string>) {
  const dados = new FormData();
  for (const [campo, valor] of Object.entries(campos)) dados.append(campo, valor);
  return dados;
}

// Formato do erro que o Prisma 7 entrega quando o banco recusa (conferido no banco real).
function erroDoBanco(codigo: string, constraint?: string) {
  return new Prisma.PrismaClientKnownRequestError("recusado pelo banco", {
    code: codigo,
    clientVersion: "7.10.1",
    meta: constraint ? { driverAdapterError: { cause: { constraint: { index: constraint } } } } : undefined,
  });
}

describe("salvarProcedimento", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registra o procedimento no equipamento escolhido, sem gravar a categoria", async () => {
    const estado = await salvarProcedimento(
      "registrar",
      ESTADO_INICIAL_FORMULARIO,
      formulario(PROCEDIMENTO_DIGITADO),
    );

    expect(prismaSimulado.procedimentoEquipamento.create).toHaveBeenCalledWith({ data: PROCEDIMENTO_TRATADO });
    expect(estado).toEqual({ situacao: "sucesso", mensagem: "Registro concluído.", erros: {}, valores: {} });
    expect(refreshSimulado).toHaveBeenCalledOnce();
  });

  it("pede a categoria e o equipamento, e aponta o erro do passo pela chave", async () => {
    const estado = await salvarProcedimento(
      "registrar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({
        ...PROCEDIMENTO_DIGITADO,
        categoriaEquipamentoId: "",
        equipamentoId: "",
        "passos.0.linkFoto": "foto.png",
      }),
    );

    expect(estado.erros).toEqual({
      categoriaEquipamentoId: MENSAGENS.selecione,
      equipamentoId: MENSAGENS.selecione,
      "passos.0.linkFoto": MENSAGENS.linkInvalido,
    });
    expect(estado.valores["passos.0.linkFoto"]).toBe("foto.png");
    expect(prismaSimulado.procedimentoEquipamento.create).not.toHaveBeenCalled();
  });

  it("recusa a versão sem o software, apontando no campo da versão, sem gravar", async () => {
    const estado = await salvarProcedimento(
      "registrar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ ...PROCEDIMENTO_DIGITADO, software: "", versaoSoftware: "8.0.1.7" }),
    );

    expect(estado.erros).toEqual({ versaoSoftware: MENSAGENS.versaoSemSoftware });
    expect(prismaSimulado.procedimentoEquipamento.create).not.toHaveBeenCalled();
  });

  it("recusa o procedimento sem nenhum passo", async () => {
    const semPassos = Object.fromEntries(
      Object.entries(PROCEDIMENTO_DIGITADO).filter(([campo]) => !campo.startsWith("passos.")),
    );

    const estado = await salvarProcedimento("registrar", ESTADO_INICIAL_FORMULARIO, formulario(semPassos));

    expect(estado.erros).toEqual({ passos: MENSAGENS.semPassos });
  });

  it("aponta no Título o título repetido no mesmo equipamento", async () => {
    prismaSimulado.procedimentoEquipamento.create.mockRejectedValueOnce(
      erroDoBanco("P2002", "uq_procedimentos_equipamento_equipamento_slug"),
    );

    const estado = await salvarProcedimento(
      "registrar",
      ESTADO_INICIAL_FORMULARIO,
      formulario(PROCEDIMENTO_DIGITADO),
    );

    expect(estado.erros).toEqual({ titulo: 'Já existe "Configuração NTRIP".' });
  });

  it("aponta no Equipamento a opção que deixou de existir antes de salvar", async () => {
    prismaSimulado.procedimentoEquipamento.create.mockRejectedValueOnce(
      erroDoBanco("P2003", "fk_procedimentos_equipamento_equipamento"),
    );

    const estado = await salvarProcedimento(
      "registrar",
      ESTADO_INICIAL_FORMULARIO,
      formulario(PROCEDIMENTO_DIGITADO),
    );

    expect(estado.erros).toEqual({ equipamentoId: MENSAGENS.selecione });
  });

  it("quando o banco falha de um jeito que não sabe apontar, avisa na tela, mantém o que foi digitado e registra o detalhe no servidor", async () => {
    const registroErro = vi.spyOn(console, "error").mockImplementation(() => {});
    const erro = erroDoBanco("P2002", "uq_desconhecida");
    prismaSimulado.procedimentoEquipamento.create.mockRejectedValueOnce(erro);

    const estado = await salvarProcedimento("registrar", ESTADO_INICIAL_FORMULARIO, formulario(PROCEDIMENTO_DIGITADO));

    expect(estado).toEqual({
      situacao: "erro",
      mensagem: MENSAGENS_FALHA.salvar,
      erros: {},
      valores: PROCEDIMENTO_DIGITADO,
    });
    expect(registroErro).toHaveBeenCalledWith(expect.any(String), erro);
    registroErro.mockRestore();
  });

  it("edita o procedimento escolhido, podendo mudar o equipamento", async () => {
    const digitado = { id: "3", ...PROCEDIMENTO_DIGITADO, equipamentoId: "8" };

    const estado = await salvarProcedimento("editar", ESTADO_INICIAL_FORMULARIO, formulario(digitado));

    expect(prismaSimulado.procedimentoEquipamento.update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: { ...PROCEDIMENTO_TRATADO, equipamentoId: 8 },
    });
    expect(estado).toEqual({ situacao: "sucesso", mensagem: "Edição concluída.", erros: {}, valores: digitado });
  });

  it("no Editar, avisa quando o procedimento não foi escolhido ou deixou de existir", async () => {
    const semEscolha = await salvarProcedimento(
      "editar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ id: "", ...PROCEDIMENTO_DIGITADO }),
    );
    expect(semEscolha.erros).toEqual({ id: MENSAGENS.selecione });

    prismaSimulado.procedimentoEquipamento.update.mockRejectedValueOnce(erroDoBanco("P2025"));
    const apagado = await salvarProcedimento(
      "editar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ id: "3", ...PROCEDIMENTO_DIGITADO }),
    );
    expect(apagado.erros).toEqual({ id: MENSAGENS.selecione });
  });
});

describe("salvarProcedimento — login", () => {
  it("quando a sessão terminou, avisa na tela, mantém o que foi digitado e não grava nada", async () => {
    vi.clearAllMocks();
    sairDoLogin();

    const estado = await salvarProcedimento("registrar", ESTADO_INICIAL_FORMULARIO, formulario(PROCEDIMENTO_DIGITADO));

    expect(estado).toEqual({
      situacao: "erro",
      mensagem: MENSAGENS_FALHA.sessaoEncerrada,
      erros: {},
      valores: PROCEDIMENTO_DIGITADO,
    });
    expect(prismaSimulado.procedimentoEquipamento.create).not.toHaveBeenCalled();
  });
});

describe("salvarProcedimento — páginas de consulta", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("depois de salvar, renova na hora as páginas de consulta do assunto", async () => {
    await salvarProcedimento("registrar", ESTADO_INICIAL_FORMULARIO, formulario(PROCEDIMENTO_DIGITADO));

    expect(updateTagSimulado).toHaveBeenCalledExactlyOnceWith(MARCADORES_CACHE.procedimentos);
  });

  it("não renova nada quando a gravação não acontece", async () => {
    await salvarProcedimento("registrar", ESTADO_INICIAL_FORMULARIO, formulario({}));

    expect(prismaSimulado.procedimentoEquipamento.create).not.toHaveBeenCalled();
    expect(updateTagSimulado).not.toHaveBeenCalled();
  });
});
