import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { salvarTemplate } from "@/app/admin/templates/acoes";
import { MARCADORES_CACHE } from "@/lib/consulta";
import { ESTADO_INICIAL_FORMULARIO, MENSAGENS_FALHA } from "@/lib/estadoFormulario";
import { MENSAGENS } from "@/lib/validacoes";
import { sairDoLogin } from "@/__tests__/loginSimulado";

const { prismaSimulado, refreshSimulado, updateTagSimulado } = vi.hoisted(() => ({
  prismaSimulado: { templateMaterial: { create: vi.fn(), update: vi.fn() } },
  refreshSimulado: vi.fn(),
  updateTagSimulado: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaSimulado }));
vi.mock("next/cache", () => ({ refresh: refreshSimulado, updateTag: updateTagSimulado }));

const TEMPLATE_DIGITADO = {
  titulo: "  template   padrão ",
  contratoId: "1",
  atividadeId: "2",
  tipoArquivoId: "3",
  versao: " 2026.1 ",
  linkDownload: " https://drive.google.com/file/d/abc ",
  descricao: "Arquivo base.",
  observacao: "",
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

describe("salvarTemplate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registra com os textos tratados, o slug e os ids convertidos", async () => {
    const estado = await salvarTemplate("registrar", ESTADO_INICIAL_FORMULARIO, formulario(TEMPLATE_DIGITADO));

    expect(prismaSimulado.templateMaterial.create).toHaveBeenCalledWith({
      data: {
        titulo: "template padrão",
        slug: "template-padrao",
        contratoId: 1,
        atividadeId: 2,
        tipoArquivoId: 3,
        versao: "2026.1",
        linkDownload: "https://drive.google.com/file/d/abc",
        descricao: "Arquivo base.",
        observacao: null,
      },
    });
    expect(estado).toEqual({ situacao: "sucesso", mensagem: "Registro concluído.", erros: {}, valores: {} });
    expect(refreshSimulado).toHaveBeenCalledOnce();
  });

  it("mostra todos os campos com problema de uma vez e não grava", async () => {
    const estado = await salvarTemplate("registrar", ESTADO_INICIAL_FORMULARIO, formulario({}));

    expect(estado.erros).toEqual({
      titulo: MENSAGENS.preencha,
      contratoId: MENSAGENS.selecione,
      atividadeId: MENSAGENS.selecione,
      tipoArquivoId: MENSAGENS.selecione,
      versao: MENSAGENS.preencha,
      linkDownload: MENSAGENS.preencha,
      descricao: MENSAGENS.preencha,
    });
    expect(prismaSimulado.templateMaterial.create).not.toHaveBeenCalled();
  });

  it("devolve o que foi digitado quando há erro", async () => {
    const digitado = { ...TEMPLATE_DIGITADO, linkDownload: "drive.google.com" };

    const estado = await salvarTemplate("registrar", ESTADO_INICIAL_FORMULARIO, formulario(digitado));

    expect(estado.erros).toEqual({ linkDownload: MENSAGENS.linkInvalido });
    expect(estado.valores).toEqual(digitado);
  });

  it("transforma o título repetido recusado pelo banco em aviso", async () => {
    prismaSimulado.templateMaterial.create.mockRejectedValueOnce(erroDoBanco("P2002"));

    const estado = await salvarTemplate("registrar", ESTADO_INICIAL_FORMULARIO, formulario(TEMPLATE_DIGITADO));

    expect(estado.erros).toEqual({ titulo: 'Já existe "template padrão".' });
  });

  it("aponta no select certo a opção que deixou de existir antes de salvar", async () => {
    prismaSimulado.templateMaterial.create.mockRejectedValueOnce(
      erroDoBanco("P2003", "fk_templates_materiais_tipo_arquivo"),
    );

    const estado = await salvarTemplate("registrar", ESTADO_INICIAL_FORMULARIO, formulario(TEMPLATE_DIGITADO));

    expect(estado.erros).toEqual({ tipoArquivoId: MENSAGENS.selecione });
  });

  it("quando o banco falha de um jeito que não sabe apontar, avisa na tela, mantém o que foi digitado e registra o detalhe no servidor", async () => {
    const registroErro = vi.spyOn(console, "error").mockImplementation(() => {});
    const erro = erroDoBanco("P2003", "fk_desconhecida");
    prismaSimulado.templateMaterial.create.mockRejectedValueOnce(erro);

    const estado = await salvarTemplate("registrar", ESTADO_INICIAL_FORMULARIO, formulario(TEMPLATE_DIGITADO));

    expect(estado).toEqual({
      situacao: "erro",
      mensagem: MENSAGENS_FALHA.salvar,
      erros: {},
      valores: TEMPLATE_DIGITADO,
    });
    expect(registroErro).toHaveBeenCalledWith(expect.any(String), erro);
    registroErro.mockRestore();
  });

  it("edita o template escolhido e mantém os valores na tela", async () => {
    const digitado = { id: "5", ...TEMPLATE_DIGITADO };

    const estado = await salvarTemplate("editar", ESTADO_INICIAL_FORMULARIO, formulario(digitado));

    expect(prismaSimulado.templateMaterial.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 5 } }),
    );
    expect(estado).toEqual({ situacao: "sucesso", mensagem: "Edição concluída.", erros: {}, valores: digitado });
  });

  it("no Editar, avisa quando o template não foi escolhido ou deixou de existir", async () => {
    const semEscolha = await salvarTemplate(
      "editar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ id: "", ...TEMPLATE_DIGITADO }),
    );
    expect(semEscolha.erros).toEqual({ id: MENSAGENS.selecione });
    expect(prismaSimulado.templateMaterial.update).not.toHaveBeenCalled();

    prismaSimulado.templateMaterial.update.mockRejectedValueOnce(erroDoBanco("P2025"));
    const apagado = await salvarTemplate(
      "editar",
      ESTADO_INICIAL_FORMULARIO,
      formulario({ id: "5", ...TEMPLATE_DIGITADO }),
    );
    expect(apagado.erros).toEqual({ id: MENSAGENS.selecione });
  });
});

describe("salvarTemplate — login", () => {
  it("quando a sessão terminou, avisa na tela, mantém o que foi digitado e não grava nada", async () => {
    vi.clearAllMocks();
    sairDoLogin();

    const estado = await salvarTemplate("registrar", ESTADO_INICIAL_FORMULARIO, formulario(TEMPLATE_DIGITADO));

    expect(estado).toEqual({
      situacao: "erro",
      mensagem: MENSAGENS_FALHA.sessaoEncerrada,
      erros: {},
      valores: TEMPLATE_DIGITADO,
    });
    expect(prismaSimulado.templateMaterial.create).not.toHaveBeenCalled();
  });
});

describe("salvarTemplate — páginas de consulta", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("depois de salvar, renova na hora as páginas de consulta do assunto", async () => {
    await salvarTemplate("registrar", ESTADO_INICIAL_FORMULARIO, formulario(TEMPLATE_DIGITADO));

    expect(updateTagSimulado).toHaveBeenCalledExactlyOnceWith(MARCADORES_CACHE.templates);
  });

  it("não renova nada quando a gravação não acontece", async () => {
    await salvarTemplate("registrar", ESTADO_INICIAL_FORMULARIO, formulario({}));

    expect(prismaSimulado.templateMaterial.create).not.toHaveBeenCalled();
    expect(updateTagSimulado).not.toHaveBeenCalled();
  });
});
