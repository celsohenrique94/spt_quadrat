import { describe, expect, it } from "vitest";
import type { ZodType } from "zod";
import {
  MENSAGENS,
  esquemaCancelamento,
  esquemaCategoriaTutorial,
  esquemaConclusao,
  esquemaContrato,
  esquemaElementoCampo,
  esquemaOrdemServico,
  esquemaPassos,
  esquemaProcedimentoEquipamento,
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

// O formulário da OS como o navegador o manda: tudo em texto, equipamentos como lista.
const ORDEM_SERVICO_VALIDA = {
  cpfCnpj: " 529.982.247-25 ",
  nome: " João  da Silva ",
  contato: "",
  telefone: "(41) 99999-8888",
  email: " Joao@Email.COM ",
  endereco: "Rua São Bento,  100",
  bairro: "Colônia Murici",
  cidade: "São José dos Pinhais",
  uf: "pr",
  cep: "83005-000",
  tipoServicoId: "2",
  equipamentos: ["4", "1", "4"],
  equipe: ["João e Pedro"],
  dataInicio: "2026-12-14",
  prazoDias: "20",
  descricao: "  Levantamento planialtimétrico do lote 4.\n\nEntregar em DWG.  ",
  observacao: "   ",
};

describe("procedimento: versão do software", () => {
  const PROCEDIMENTO_VALIDO = {
    equipamentoId: "7",
    titulo: "Configuração NTRIP",
    descricao: "Conecta o receptor à rede de correção.",
    passos: [{ descricao: "Conectar o coletor." }],
  };

  it("recusa a versão sem o software, apontando no campo da versão", () => {
    for (const software of [undefined, "", "   "]) {
      expect(
        primeiraMensagemPorCampo(esquemaProcedimentoEquipamento, { ...PROCEDIMENTO_VALIDO, software, versaoSoftware: "8.0" }),
      ).toEqual({ versaoSoftware: MENSAGENS.versaoSemSoftware });
    }
  });

  it("aceita software com ou sem versão, e nenhum dos dois", () => {
    expect(
      esquemaProcedimentoEquipamento.safeParse({ ...PROCEDIMENTO_VALIDO, software: "LandStar 8", versaoSoftware: "8.0" })
        .success,
    ).toBe(true);
    expect(esquemaProcedimentoEquipamento.safeParse({ ...PROCEDIMENTO_VALIDO, software: "LandStar 8" }).success).toBe(true);
    expect(esquemaProcedimentoEquipamento.safeParse({ ...PROCEDIMENTO_VALIDO, versaoSoftware: "  " }).success).toBe(true);
  });
});

describe("ordem de serviço", () => {
  it("trata cada campo e separa o que vai para cada tabela", () => {
    expect(esquemaOrdemServico.parse(ORDEM_SERVICO_VALIDA)).toEqual({
      cliente: {
        cpfCnpj: "52998224725",
        nome: "João da Silva",
        contato: null,
        telefone: "41999998888",
        email: "joao@email.com",
      },
      endereco: {
        endereco: "Rua São Bento, 100",
        bairro: "Colônia Murici",
        cidade: "São José dos Pinhais",
        uf: "PR",
        cep: "83005000",
        enderecoPadronizado: "rua sao bento, 100|colonia murici|sao jose dos pinhais|pr|83005000",
      },
      ordem: {
        tipoServicoId: 2,
        equipe: "João e Pedro",
        dataInicio: new Date("2026-12-14T00:00:00Z"),
        prazoDias: 20,
        descricao: "Levantamento planialtimétrico do lote 4.\n\nEntregar em DWG.",
        observacao: null,
      },
      // Equipamento marcado duas vezes entra uma vez só.
      equipamentos: [4, 1],
    });
  });

  it("junta as equipes numa linha cada, limpando os espaços de cada uma", () => {
    const resultado = esquemaOrdemServico.parse({ ...ORDEM_SERVICO_VALIDA, equipe: ["  João e  Pedro ", "Ana"] });
    expect(resultado.ordem.equipe).toBe("João e Pedro\nAna");
  });

  it("recusa equipe em branco: no campo único pede para preencher, entre várias pede para preencher ou remover", () => {
    expect(primeiraMensagemPorCampo(esquemaOrdemServico, { ...ORDEM_SERVICO_VALIDA, equipe: ["   "] })).toEqual({
      "equipe.0": MENSAGENS.preencha,
    });
    expect(primeiraMensagemPorCampo(esquemaOrdemServico, { ...ORDEM_SERVICO_VALIDA, equipe: ["João", " ", "Ana"] })).toEqual({
      "equipe.1": MENSAGENS.equipeEmBranco,
    });
    expect(primeiraMensagemPorCampo(esquemaOrdemServico, { ...ORDEM_SERVICO_VALIDA, equipe: [] })).toEqual({
      equipe: MENSAGENS.preencha,
    });
  });

  it("aceita até 150 caracteres nas equipes juntas, contando a quebra de linha entre elas", () => {
    const noLimite = { ...ORDEM_SERVICO_VALIDA, equipe: ["a".repeat(100), "b".repeat(49)] };
    expect(esquemaOrdemServico.parse(noLimite).ordem.equipe).toHaveLength(150);
    const passou = { ...ORDEM_SERVICO_VALIDA, equipe: ["a".repeat(100), "b".repeat(50)] };
    expect(primeiraMensagemPorCampo(esquemaOrdemServico, passou)).toEqual({ equipe: MENSAGENS.equipesLongas(150) });
    expect(primeiraMensagemPorCampo(esquemaOrdemServico, { ...ORDEM_SERVICO_VALIDA, equipe: ["a".repeat(151)] })).toEqual({
      equipe: MENSAGENS.equipesLongas(150),
    });
  });

  it("aceita CNPJ alfanumérico e telefone fixo", () => {
    const resultado = esquemaOrdemServico.parse({ ...ORDEM_SERVICO_VALIDA, cpfCnpj: "12.abc.345/01de-35", telefone: "41 3333-4444" });
    expect(resultado.cliente.cpfCnpj).toBe("12ABC34501DE35");
    expect(resultado.cliente.telefone).toBe("4133334444");
  });

  it("mostra todos os erros de uma vez, um por campo", () => {
    const vazio = Object.fromEntries(Object.keys(ORDEM_SERVICO_VALIDA).map((campo) => [campo, ""]));
    expect(primeiraMensagemPorCampo(esquemaOrdemServico, { ...vazio, equipamentos: [] })).toEqual({
      cpfCnpj: MENSAGENS.preencha,
      nome: MENSAGENS.preencha,
      endereco: MENSAGENS.preencha,
      bairro: MENSAGENS.preencha,
      cidade: MENSAGENS.preencha,
      uf: MENSAGENS.selecione,
      cep: MENSAGENS.preencha,
      tipoServicoId: MENSAGENS.selecione,
      equipamentos: MENSAGENS.semEquipamentos,
      equipe: MENSAGENS.preencha,
      dataInicio: MENSAGENS.preencha,
      prazoDias: MENSAGENS.preencha,
      descricao: MENSAGENS.preencha,
    });
  });

  it("aceita os opcionais em branco ou ausentes", () => {
    const resultado = esquemaOrdemServico.parse({ ...ORDEM_SERVICO_VALIDA, contato: undefined, telefone: "", email: "  " });
    expect(resultado.cliente).toMatchObject({ contato: null, telefone: null, email: null });
  });

  it.each([
    ["cpfCnpj", "529.982.247-26", MENSAGENS.cpfCnpjInvalido],
    ["cpfCnpj", "111.111.111-11", MENSAGENS.cpfCnpjInvalido],
    ["telefone", "99999-8888", MENSAGENS.telefoneInvalido],
    ["telefone", "(41) 99999-88889", MENSAGENS.telefoneInvalido],
    ["telefone", "não tenho", MENSAGENS.telefoneInvalido],
    ["email", "joao@", MENSAGENS.emailInvalido],
    ["email", "joao.email.com", MENSAGENS.emailInvalido],
    ["uf", "XX", MENSAGENS.selecione],
    ["uf", "Paraná", MENSAGENS.selecione],
    ["cep", "83005-00", MENSAGENS.cepInvalido],
    ["cep", "sem cep", MENSAGENS.cepInvalido],
    ["dataInicio", "2026-02-30", MENSAGENS.dataInvalida],
    ["dataInicio", "14/12/2026", MENSAGENS.dataInvalida],
    ["prazoDias", "0", MENSAGENS.diasInvalidos],
    ["prazoDias", "-5", MENSAGENS.diasInvalidos],
    ["prazoDias", "2.5", MENSAGENS.diasInvalidos],
    ["prazoDias", "vinte", MENSAGENS.diasInvalidos],
    ["prazoDias", "40000", MENSAGENS.diasInvalidos],
    ["nome", "a".repeat(101), MENSAGENS.maximo(100)],
    ["bairro", "a".repeat(51), MENSAGENS.maximo(50)],
  ])("recusa %s = %j com a mensagem certa", (campo, valor, mensagem) => {
    expect(primeiraMensagemPorCampo(esquemaOrdemServico, { ...ORDEM_SERVICO_VALIDA, [campo]: valor })).toEqual({
      [campo]: mensagem,
    });
  });

  it("aceita o 29 de fevereiro só em ano bissexto", () => {
    expect(esquemaOrdemServico.safeParse({ ...ORDEM_SERVICO_VALIDA, dataInicio: "2028-02-29" }).success).toBe(true);
    expect(esquemaOrdemServico.safeParse({ ...ORDEM_SERVICO_VALIDA, dataInicio: "2027-02-29" }).success).toBe(false);
  });

  it("recusa equipamento sem nenhum marcado ou com valor que não é opção", () => {
    expect(primeiraMensagemPorCampo(esquemaOrdemServico, { ...ORDEM_SERVICO_VALIDA, equipamentos: undefined })).toEqual({
      equipamentos: MENSAGENS.semEquipamentos,
    });
    expect(esquemaOrdemServico.safeParse({ ...ORDEM_SERVICO_VALIDA, equipamentos: ["abc"] }).success).toBe(false);
  });
});

describe("concluir e cancelar a OS", () => {
  it("concluir exige o número da OS e o tempo de serviço", () => {
    expect(esquemaConclusao(37).parse({ numeroConfirmado: " 37 ", tempoServicoDias: "15" })).toEqual({
      numeroConfirmado: "37",
      tempoServicoDias: 15,
    });
    expect(primeiraMensagemPorCampo(esquemaConclusao(37), { numeroConfirmado: "", tempoServicoDias: "" })).toEqual({
      numeroConfirmado: MENSAGENS.preencha,
      tempoServicoDias: MENSAGENS.preencha,
    });
    expect(primeiraMensagemPorCampo(esquemaConclusao(37), { numeroConfirmado: "37", tempoServicoDias: "0" })).toEqual({
      tempoServicoDias: MENSAGENS.diasInvalidos,
    });
  });

  it.each(["36", "370", "3 7", "#37", "37a"])("recusa o número %j digitado para a OS 37", (numero) => {
    expect(primeiraMensagemPorCampo(esquemaCancelamento(37), { numeroConfirmado: numero })).toEqual({
      numeroConfirmado: MENSAGENS.numeroNaoConfere,
    });
  });

  it("cancelar aceita o número com zeros à esquerda e não pede tempo de serviço", () => {
    expect(esquemaCancelamento(37).parse({ numeroConfirmado: "037" })).toEqual({ numeroConfirmado: "037" });
  });
});
