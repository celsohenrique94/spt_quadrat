import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { salvarTutorial } from "@/app/admin/tutoriais/acoes";
import { MARCADORES_CACHE } from "@/lib/consulta";
import { ESTADO_INICIAL_FORMULARIO, MENSAGENS_FALHA } from "@/lib/estadoFormulario";
import { MENSAGENS } from "@/lib/validacoes";
import { sairDoLogin } from "@/__tests__/loginSimulado";

const { prismaSimulado, refreshSimulado, updateTagSimulado } = vi.hoisted(() => ({
  prismaSimulado: { tutorial: { create: vi.fn(), update: vi.fn() } },
  refreshSimulado: vi.fn(),
  updateTagSimulado: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaSimulado }));
vi.mock("next/cache", () => ({ refresh: refreshSimulado, updateTag: updateTagSimulado }));

const TUTORIAL_DIGITADO = {
  softwareId: "1",
  categoriaTutorialId: "4",
  rotulo: " SUPERFÍCIE ",
  titulo: "criar   superfície",
  comando: "",
  descricao: " Cria a superfície a partir dos pontos. ",
  linkVideo: "",
  observacao: "",
  "passos.0.descricao": " Abrir o Prospector ",
  "passos.0.linkFoto": "",
  "passos.0.linkVideo": "",
  "passos.3.descricao": "Clicar em Create Surface",
  "passos.3.linkFoto": " https://res.cloudinary.com/demo/passo.png ",
  "passos.3.linkVideo": "",
};

const TUTORIAL_TRATADO = {
  categoriaTutorialId: 4,
  rotulo: "SUPERFÍCIE",
  titulo: "criar superfície",
  slug: "criar-superficie",
  comando: null,
  descricao: "Cria a superfície a partir dos pontos.",
  linkVideo: null,
  passos: [
    { descricao: "Abrir o Prospector", linkFoto: null, linkVideo: null },
    { descricao: "Clicar em Create Surface", linkFoto: "https://res.cloudinary.com/demo/passo.png", linkVideo: null },
  ],
  observacao: null,
};

function formulario(campos: Record<string, string>) {
  const dados = new FormData();
  for (const [campo, valor] of Object.entries(campos)) dados.append(campo, valor);
  return dados;
}

function semPassos(campos: Record<string, string>) {
  return Object.fromEntries(Object.entries(campos).filter(([campo]) => !campo.startsWith("passos.")));
}

// Formato do erro que o Prisma 7 entrega quando o banco recusa (conferido no banco real).
function erroDoBanco(codigo: string, constraint?: string) {
  return new Prisma.PrismaClientKnownRequestError("recusado pelo banco", {
    code: codigo,
    clientVersion: "7.10.1",
    meta: constraint ? { driverAdapterError: { cause: { constraint: { index: constraint } } } } : undefined,
  });
}

describe("salvarTutorial", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registra o tutorial com os passos na ordem da tela, sem gravar o software", async () => {
    const estado = await salvarTutorial("registrar", ESTADO_INICIAL_FORMULARIO, formulario(TUTORIAL_DIGITADO));

    expect(prismaSimulado.tutorial.create).toHaveBeenCalledWith({ data: TUTORIAL_TRATADO });
    expect(estado).toEqual({ situacao: "sucesso", mensagem: "Registro concluído.", erros: {}, valores: {} });
    expect(refreshSimulado).toHaveBeenCalledOnce();
  });

  it("aponta o erro de cada passo pela chave dele e devolve o que foi digitado", async () => {
    const estado = await salvarTutorial(
      "registrar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ ...TUTORIAL_DIGITADO, "passos.0.descricao": "   ", "passos.3.linkVideo": "youtu.be/x" }),
    );

    expect(estado.erros).toEqual({
      "passos.0.descricao": MENSAGENS.preencha,
      "passos.3.linkVideo": MENSAGENS.linkInvalido,
    });
    expect(estado.valores["passos.3.linkVideo"]).toBe("youtu.be/x");
    expect(estado.valores.softwareId).toBe("1");
    expect(prismaSimulado.tutorial.create).not.toHaveBeenCalled();
  });

  it("recusa o tutorial sem nenhum passo", async () => {
    const estado = await salvarTutorial(
      "registrar",
      ESTADO_INICIAL_FORMULARIO,
      formulario(semPassos(TUTORIAL_DIGITADO)),
    );

    expect(estado.erros).toEqual({ passos: MENSAGENS.semPassos });
    expect(prismaSimulado.tutorial.create).not.toHaveBeenCalled();
  });

  it("pede o software e a categoria quando nenhum foi escolhido", async () => {
    const estado = await salvarTutorial(
      "registrar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ ...TUTORIAL_DIGITADO, softwareId: "", categoriaTutorialId: "" }),
    );

    expect(estado.erros).toEqual({ softwareId: MENSAGENS.selecione, categoriaTutorialId: MENSAGENS.selecione });
    expect(prismaSimulado.tutorial.create).not.toHaveBeenCalled();
  });

  it("aponta o título repetido no campo Título", async () => {
    prismaSimulado.tutorial.create.mockRejectedValueOnce(erroDoBanco("P2002", "uq_tutoriais_slug"));

    const estado = await salvarTutorial("registrar", ESTADO_INICIAL_FORMULARIO, formulario(TUTORIAL_DIGITADO));

    expect(estado.erros).toEqual({ titulo: 'Já existe "criar superfície".' });
  });

  it("aponta na Categoria a opção que deixou de existir antes de salvar", async () => {
    prismaSimulado.tutorial.create.mockRejectedValueOnce(erroDoBanco("P2003", "fk_tutoriais_categoria_tutorial"));

    const estado = await salvarTutorial("registrar", ESTADO_INICIAL_FORMULARIO, formulario(TUTORIAL_DIGITADO));

    expect(estado.erros).toEqual({ categoriaTutorialId: MENSAGENS.selecione });
  });

  it("quando o banco falha de um jeito que não sabe apontar, avisa na tela, mantém o que foi digitado e registra o detalhe no servidor", async () => {
    const registroErro = vi.spyOn(console, "error").mockImplementation(() => {});
    const erro = erroDoBanco("P2002", "uq_desconhecida");
    prismaSimulado.tutorial.create.mockRejectedValueOnce(erro);

    const estado = await salvarTutorial("registrar", ESTADO_INICIAL_FORMULARIO, formulario(TUTORIAL_DIGITADO));

    expect(estado).toEqual({
      situacao: "erro",
      mensagem: MENSAGENS_FALHA.salvar,
      erros: {},
      valores: TUTORIAL_DIGITADO,
    });
    expect(registroErro).toHaveBeenCalledWith(expect.any(String), erro);
    registroErro.mockRestore();
  });

  it("edita o tutorial escolhido, trocando a lista de passos inteira", async () => {
    const digitado = { id: "5", ...TUTORIAL_DIGITADO };

    const estado = await salvarTutorial("editar", ESTADO_INICIAL_FORMULARIO, formulario(digitado));

    expect(prismaSimulado.tutorial.update).toHaveBeenCalledWith({ where: { id: 5 }, data: TUTORIAL_TRATADO });
    expect(estado).toEqual({ situacao: "sucesso", mensagem: "Edição concluída.", erros: {}, valores: digitado });
  });

  it("no Editar, avisa quando o tutorial não foi escolhido ou deixou de existir", async () => {
    const semEscolha = await salvarTutorial(
      "editar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ id: "", ...TUTORIAL_DIGITADO }),
    );
    expect(semEscolha.erros).toEqual({ id: MENSAGENS.selecione });

    prismaSimulado.tutorial.update.mockRejectedValueOnce(erroDoBanco("P2025"));
    const apagado = await salvarTutorial(
      "editar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ id: "5", ...TUTORIAL_DIGITADO }),
    );
    expect(apagado.erros).toEqual({ id: MENSAGENS.selecione });
  });
});

describe("salvarTutorial — login", () => {
  it("quando a sessão terminou, avisa na tela, mantém o que foi digitado e não grava nada", async () => {
    vi.clearAllMocks();
    sairDoLogin();

    const estado = await salvarTutorial("registrar", ESTADO_INICIAL_FORMULARIO, formulario(TUTORIAL_DIGITADO));

    expect(estado).toEqual({
      situacao: "erro",
      mensagem: MENSAGENS_FALHA.sessaoEncerrada,
      erros: {},
      valores: TUTORIAL_DIGITADO,
    });
    expect(prismaSimulado.tutorial.create).not.toHaveBeenCalled();
  });
});

describe("salvarTutorial — páginas de consulta", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("depois de salvar, renova na hora as páginas de consulta do assunto", async () => {
    await salvarTutorial("registrar", ESTADO_INICIAL_FORMULARIO, formulario(TUTORIAL_DIGITADO));

    expect(updateTagSimulado).toHaveBeenCalledExactlyOnceWith(MARCADORES_CACHE.tutoriais);
  });

  it("não renova nada quando a gravação não acontece", async () => {
    await salvarTutorial("registrar", ESTADO_INICIAL_FORMULARIO, formulario({}));

    expect(prismaSimulado.tutorial.create).not.toHaveBeenCalled();
    expect(updateTagSimulado).not.toHaveBeenCalled();
  });
});
