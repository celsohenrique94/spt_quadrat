import { describe, expect, it } from "vitest";
import type { ZodType } from "zod";
import {
  MENSAGENS,
  esquemaCategoriaTutorial,
  esquemaContrato,
  esquemaElementoCampo,
  esquemaPassos,
  esquemaRepresentacaoDesenho,
  esquemaSoftware,
  esquemaTemplateMaterial,
  esquemaTipoElemento,
  esquemaTipoServico,
  esquemaTutorial,
} from "@/lib/validacoes";

// Primeira mensagem de cada campo, que é a que a tela mostra em vermelho.
function primeiraMensagemPorCampo(esquema: ZodType, dados: unknown) {
  const resultado = esquema.safeParse(dados);
  if (resultado.success) return {};
  const mensagens: Record<string, string> = {};
  for (const problema of resultado.error.issues) {
    mensagens[problema.path.join(".")] ??= problema.message;
  }
  return mensagens;
}

const ELEMENTO_VALIDO = {
  codigo: "mf-i",
  nome: "meio fio inferior",
  tipoElementoId: "1",
  categoriaElementoId: "2",
};

const TUTORIAL_VALIDO = {
  categoriaTutorialId: "1",
  rotulo: " SUPERFÍCIE ",
  titulo: "Criar  Superfície",
  descricao: "Cria a superfície a partir dos pontos.",
  passos: [{ descricao: "Abra o Civil 3D." }],
};

const TEMPLATE_VALIDO = {
  contratoId: "1",
  atividadeId: "1",
  tipoArquivoId: "1",
  titulo: "Template Padrão",
  descricao: "Arquivo base.",
  versao: "1.0",
  linkDownload: " https://drive.google.com/file/d/abc ",
};

describe("tabelas de opções", () => {
  it("trata o nome conforme a tabela e gera o slug", () => {
    expect(esquemaTipoElemento.parse({ nome: "  drenagem   pluvial " })).toEqual({
      nome: "Drenagem Pluvial",
      slug: "drenagem-pluvial",
    });
    expect(esquemaContrato.parse({ nome: " smop opo " })).toEqual({ nome: "SMOP OPO", slug: "smop-opo" });
    expect(esquemaSoftware.parse({ nome: "Civil   3D" })).toEqual({ nome: "Civil 3D", slug: "civil-3d" });
    expect(esquemaTipoServico.parse({ nome: " locação  de obras " })).toEqual({
      nome: "Locação De Obras",
      slug: "locacao-de-obras",
    });
  });

  it.each([
    [{ nome: "   " }, MENSAGENS.preencha],
    [{}, MENSAGENS.preencha],
    [{ nome: "!!!" }, MENSAGENS.semLetraOuNumero],
    [{ nome: "a".repeat(101) }, MENSAGENS.maximo(100)],
  ])("recusa %j com a mensagem certa", (dados, mensagem) => {
    expect(primeiraMensagemPorCampo(esquemaTipoElemento, dados)).toEqual({ nome: mensagem });
  });

  it("aceita 100 caracteres contados depois da limpeza", () => {
    expect(esquemaTipoElemento.safeParse({ nome: `  ${"a".repeat(100)}  ` }).success).toBe(true);
  });

  it("converte a opção escolhida em número e recusa escolha vazia ou fora do limite do banco", () => {
    expect(esquemaCategoriaTutorial.parse({ softwareId: "3", nome: "superfícies" })).toEqual({
      softwareId: 3,
      nome: "Superfícies",
      slug: "superficies",
    });
    for (const softwareId of ["", undefined, "abc", "1.5", "-1", "40000"]) {
      expect(primeiraMensagemPorCampo(esquemaCategoriaTutorial, { softwareId, nome: "Tarefas" })).toEqual({
        softwareId: MENSAGENS.selecione,
      });
    }
  });
});

describe("campos opcionais e links", () => {
  it("grava campo opcional em branco como nulo", () => {
    const elemento = esquemaElementoCampo.parse({
      ...ELEMENTO_VALIDO,
      descricao: "   ",
      linkFoto: "",
      observacao: undefined,
    });
    expect(elemento).toMatchObject({
      codigo: "MF I",
      nome: "Meio Fio Inferior",
      slug: "meio-fio-inferior",
      tipoElementoId: 1,
      categoriaElementoId: 2,
      descricao: null,
      linkFoto: null,
      linkVideo: null,
      observacao: null,
    });
  });

  it("aceita link http ou https com as pontas limpas", () => {
    const representacao = esquemaRepresentacaoDesenho.parse({
      linkSimbolo: " https://res.cloudinary.com/demo/image/upload/simbolo.png ",
      linkVideo: "http://youtu.be/abc",
    });
    expect(representacao.linkSimbolo).toBe("https://res.cloudinary.com/demo/image/upload/simbolo.png");
    expect(representacao.linkVideo).toBe("http://youtu.be/abc");
  });

  it.each(["youtube.com/watch?v=abc", "javascript:alert(1)", "ftp://site.com/arquivo", "https://localhost", "https:site.com"])(
    "recusa o link %j",
    (link) => {
      expect(primeiraMensagemPorCampo(esquemaElementoCampo, { ...ELEMENTO_VALIDO, linkVideo: link })).toEqual({
        linkVideo: MENSAGENS.linkInvalido,
      });
    },
  );

  it("exige o link de download do template", () => {
    expect(esquemaTemplateMaterial.parse(TEMPLATE_VALIDO).linkDownload).toBe("https://drive.google.com/file/d/abc");
    expect(primeiraMensagemPorCampo(esquemaTemplateMaterial, { ...TEMPLATE_VALIDO, linkDownload: "  " })).toEqual({
      linkDownload: MENSAGENS.preencha,
    });
    expect(primeiraMensagemPorCampo(esquemaTemplateMaterial, { ...TEMPLATE_VALIDO, linkDownload: "drive" })).toEqual({
      linkDownload: MENSAGENS.linkInvalido,
    });
  });

  it("conta o limite do código depois do tratamento", () => {
    expect(primeiraMensagemPorCampo(esquemaElementoCampo, { ...ELEMENTO_VALIDO, codigo: "a".repeat(21) })).toEqual({
      codigo: MENSAGENS.maximo(20),
    });
    expect(esquemaElementoCampo.safeParse({ ...ELEMENTO_VALIDO, codigo: `-${"a".repeat(20)}-` }).success).toBe(true);
  });
});

describe("passos", () => {
  it("exige pelo menos um passo", () => {
    expect(primeiraMensagemPorCampo(esquemaPassos, [])).toEqual({ "": MENSAGENS.semPassos });
    expect(primeiraMensagemPorCampo(esquemaTutorial, { ...TUTORIAL_VALIDO, passos: undefined })).toEqual({
      passos: MENSAGENS.semPassos,
    });
  });

  it("grava só as chaves combinadas, com links ausentes como nulo", () => {
    expect(esquemaPassos.parse([{ descricao: "  Abra o Civil 3D.  ", linkVideo: "", extra: "lixo" }])).toEqual([
      { descricao: "Abra o Civil 3D.", linkFoto: null, linkVideo: null },
    ]);
  });

  it("aponta o passo e o campo com problema", () => {
    expect(
      primeiraMensagemPorCampo(esquemaTutorial, {
        ...TUTORIAL_VALIDO,
        passos: [{ descricao: "Ok" }, { descricao: "   ", linkFoto: "foto.png" }],
      }),
    ).toEqual({ "passos.1.descricao": MENSAGENS.preencha, "passos.1.linkFoto": MENSAGENS.linkInvalido });
  });
});

describe("tutorial completo", () => {
  it("trata todos os campos e gera o slug pelo título", () => {
    expect(esquemaTutorial.parse({ ...TUTORIAL_VALIDO, comando: "  Create   Surface " })).toEqual({
      categoriaTutorialId: 1,
      rotulo: "SUPERFÍCIE",
      titulo: "Criar Superfície",
      slug: "criar-superficie",
      comando: "Create Surface",
      descricao: "Cria a superfície a partir dos pontos.",
      linkVideo: null,
      passos: [{ descricao: "Abra o Civil 3D.", linkFoto: null, linkVideo: null }],
      observacao: null,
    });
  });

  it("mostra todos os campos com problema de uma vez", () => {
    expect(primeiraMensagemPorCampo(esquemaTutorial, {})).toEqual({
      categoriaTutorialId: MENSAGENS.selecione,
      rotulo: MENSAGENS.preencha,
      titulo: MENSAGENS.preencha,
      descricao: MENSAGENS.preencha,
      passos: MENSAGENS.semPassos,
    });
  });
});
