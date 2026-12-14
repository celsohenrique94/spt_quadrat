import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { salvarElemento } from "@/app/admin/elementos/acoes";
import { MARCADORES_CACHE } from "@/lib/consulta";
import { ESTADO_INICIAL_FORMULARIO, MENSAGENS_FALHA } from "@/lib/estadoFormulario";
import { MENSAGENS } from "@/lib/validacoes";
import { sairDoLogin } from "@/__tests__/loginSimulado";

const { prismaSimulado, refreshSimulado, updateTagSimulado } = vi.hoisted(() => ({
  prismaSimulado: { elementoCampo: { create: vi.fn(), update: vi.fn() } },
  refreshSimulado: vi.fn(),
  updateTagSimulado: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaSimulado }));
vi.mock("next/cache", () => ({ refresh: refreshSimulado, updateTag: updateTagSimulado }));

const ELEMENTO_DIGITADO = {
  codigo: " mf-i ",
  nome: "meio fio inferior",
  tipoElementoId: "1",
  categoriaElementoId: "2",
  descricao: "",
  linkFoto: " https://res.cloudinary.com/demo/foto.jpg ",
  linkVideo: "",
  observacao: "",
  "desenho.descricao": "Desenhar como polilinha.",
  "desenho.linkSimbolo": "",
  "desenho.linkVideo": "",
  "desenho.observacao": "",
};

const ELEMENTO_TRATADO = {
  codigo: "MF I",
  nome: "Meio Fio Inferior",
  slug: "meio-fio-inferior",
  tipoElementoId: 1,
  categoriaElementoId: 2,
  descricao: null,
  linkFoto: "https://res.cloudinary.com/demo/foto.jpg",
  linkVideo: null,
  observacao: null,
};

const REPRESENTACAO_TRATADA = {
  descricao: "Desenhar como polilinha.",
  linkSimbolo: null,
  linkVideo: null,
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

describe("salvarElemento", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registra o elemento e a representação juntos, com os textos tratados", async () => {
    const estado = await salvarElemento("registrar", ESTADO_INICIAL_FORMULARIO, formulario(ELEMENTO_DIGITADO));

    expect(prismaSimulado.elementoCampo.create).toHaveBeenCalledWith({
      data: { ...ELEMENTO_TRATADO, representacaoDesenho: { create: REPRESENTACAO_TRATADA } },
    });
    expect(estado).toEqual({ situacao: "sucesso", mensagem: "Registro concluído.", erros: {}, valores: {} });
    expect(refreshSimulado).toHaveBeenCalledOnce();
  });

  it("registra a representação mesmo com a parte Desenho toda em branco", async () => {
    await salvarElemento(
      "registrar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ ...ELEMENTO_DIGITADO, "desenho.descricao": "   " }),
    );

    expect(prismaSimulado.elementoCampo.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        representacaoDesenho: {
          create: { descricao: null, linkSimbolo: null, linkVideo: null, observacao: null },
        },
      }),
    });
  });

  it("mostra os erros das partes Campo e Desenho de uma vez, cada um no seu campo", async () => {
    const estado = await salvarElemento(
      "registrar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ ...ELEMENTO_DIGITADO, codigo: "", linkVideo: "youtu.be/x", "desenho.linkSimbolo": "simbolo.png" }),
    );

    expect(estado.erros).toEqual({
      codigo: MENSAGENS.preencha,
      linkVideo: MENSAGENS.linkInvalido,
      "desenho.linkSimbolo": MENSAGENS.linkInvalido,
    });
    expect(estado.valores["desenho.linkSimbolo"]).toBe("simbolo.png");
    expect(prismaSimulado.elementoCampo.create).not.toHaveBeenCalled();
  });

  it.each([
    ["uq_elementos_campo_codigo", { codigo: 'Já existe "MF I".' }],
    ["uq_elementos_campo_slug", { nome: 'Já existe "Meio Fio Inferior".' }],
  ])("aponta o valor repetido (%s) no campo certo", async (constraint, errosEsperados) => {
    prismaSimulado.elementoCampo.create.mockRejectedValueOnce(erroDoBanco("P2002", constraint));

    const estado = await salvarElemento("registrar", ESTADO_INICIAL_FORMULARIO, formulario(ELEMENTO_DIGITADO));

    expect(estado.erros).toEqual(errosEsperados);
  });

  it("aponta no select certo a opção que deixou de existir antes de salvar", async () => {
    prismaSimulado.elementoCampo.create.mockRejectedValueOnce(
      erroDoBanco("P2003", "fk_elementos_campo_categoria_elemento"),
    );

    const estado = await salvarElemento("registrar", ESTADO_INICIAL_FORMULARIO, formulario(ELEMENTO_DIGITADO));

    expect(estado.erros).toEqual({ categoriaElementoId: MENSAGENS.selecione });
  });

  it("quando o banco falha de um jeito que não sabe apontar, avisa na tela, mantém o que foi digitado e registra o detalhe no servidor", async () => {
    const registroErro = vi.spyOn(console, "error").mockImplementation(() => {});
    const erro = erroDoBanco("P2002", "uq_desconhecida");
    prismaSimulado.elementoCampo.create.mockRejectedValueOnce(erro);

    const estado = await salvarElemento("registrar", ESTADO_INICIAL_FORMULARIO, formulario(ELEMENTO_DIGITADO));

    expect(estado).toEqual({
      situacao: "erro",
      mensagem: MENSAGENS_FALHA.salvar,
      erros: {},
      valores: ELEMENTO_DIGITADO,
    });
    expect(registroErro).toHaveBeenCalledWith(expect.any(String), erro);
    registroErro.mockRestore();
  });

  it("edita o elemento escolhido e a representação dele na mesma gravação", async () => {
    const digitado = { id: "9", ...ELEMENTO_DIGITADO };

    const estado = await salvarElemento("editar", ESTADO_INICIAL_FORMULARIO, formulario(digitado));

    expect(prismaSimulado.elementoCampo.update).toHaveBeenCalledWith({
      where: { id: 9 },
      data: {
        ...ELEMENTO_TRATADO,
        representacaoDesenho: { upsert: { create: REPRESENTACAO_TRATADA, update: REPRESENTACAO_TRATADA } },
      },
    });
    expect(estado).toEqual({ situacao: "sucesso", mensagem: "Edição concluída.", erros: {}, valores: digitado });
  });

  it("no Editar, avisa quando o elemento não foi escolhido ou deixou de existir", async () => {
    const semEscolha = await salvarElemento(
      "editar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ id: "", ...ELEMENTO_DIGITADO }),
    );
    expect(semEscolha.erros).toEqual({ id: MENSAGENS.selecione });

    prismaSimulado.elementoCampo.update.mockRejectedValueOnce(erroDoBanco("P2025"));
    const apagado = await salvarElemento(
      "editar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ id: "9", ...ELEMENTO_DIGITADO }),
    );
    expect(apagado.erros).toEqual({ id: MENSAGENS.selecione });
  });
});

describe("salvarElemento — login", () => {
  it("quando a sessão terminou, avisa na tela, mantém o que foi digitado e não grava nada", async () => {
    vi.clearAllMocks();
    sairDoLogin();

    const estado = await salvarElemento("registrar", ESTADO_INICIAL_FORMULARIO, formulario(ELEMENTO_DIGITADO));

    expect(estado).toEqual({
      situacao: "erro",
      mensagem: MENSAGENS_FALHA.sessaoEncerrada,
      erros: {},
      valores: ELEMENTO_DIGITADO,
    });
    expect(prismaSimulado.elementoCampo.create).not.toHaveBeenCalled();
  });
});

describe("salvarElemento — páginas de consulta", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("depois de salvar, renova na hora as páginas de consulta do assunto", async () => {
    await salvarElemento("registrar", ESTADO_INICIAL_FORMULARIO, formulario(ELEMENTO_DIGITADO));

    expect(updateTagSimulado).toHaveBeenCalledExactlyOnceWith(MARCADORES_CACHE.elementos);
  });

  it("não renova nada quando a gravação não acontece", async () => {
    await salvarElemento("registrar", ESTADO_INICIAL_FORMULARIO, formulario({}));

    expect(prismaSimulado.elementoCampo.create).not.toHaveBeenCalled();
    expect(updateTagSimulado).not.toHaveBeenCalled();
  });
});
