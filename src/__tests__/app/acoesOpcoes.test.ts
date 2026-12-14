import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { salvarOpcao } from "@/app/admin/opcoes/acoes";
import { MARCADORES_CACHE } from "@/lib/consulta";
import { ESTADO_INICIAL_FORMULARIO as ESTADO_INICIAL, MENSAGENS_FALHA } from "@/lib/estadoFormulario";
import { MENSAGENS } from "@/lib/validacoes";
import { sairDoLogin } from "@/__tests__/loginSimulado";

const { prismaSimulado, refreshSimulado, updateTagSimulado } = vi.hoisted(() => {
  const criarModelo = () => ({ create: vi.fn(), update: vi.fn(), findMany: vi.fn() });
  return {
    prismaSimulado: {
      tipoElemento: criarModelo(),
      categoriaElemento: criarModelo(),
      software: criarModelo(),
      categoriaTutorial: criarModelo(),
      contrato: criarModelo(),
      atividade: criarModelo(),
      tipoArquivo: criarModelo(),
      categoriaEquipamento: criarModelo(),
      equipamento: criarModelo(),
      tipoServico: criarModelo(),
    },
    refreshSimulado: vi.fn(),
    updateTagSimulado: vi.fn(),
  };
});

vi.mock("@/lib/prisma", () => ({ prisma: prismaSimulado }));
vi.mock("next/cache", () => ({ refresh: refreshSimulado, updateTag: updateTagSimulado }));


function formulario(campos: Record<string, string>) {
  const dados = new FormData();
  for (const [campo, valor] of Object.entries(campos)) dados.append(campo, valor);
  return dados;
}

function erroDoBanco(codigo: string) {
  return new Prisma.PrismaClientKnownRequestError("recusado pelo banco", { code: codigo, clientVersion: "7.10.1" });
}

describe("salvarOpcao", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registra com o nome tratado e o slug, limpa o formulário e atualiza a tela", async () => {
    const estado = await salvarOpcao("contratos", "registrar", ESTADO_INICIAL, formulario({ nome: " ippuc " }));

    expect(prismaSimulado.contrato.create).toHaveBeenCalledWith({ data: { nome: "IPPUC", slug: "ippuc" } });
    expect(estado).toEqual({ situacao: "sucesso", mensagem: "Registro concluído.", erros: {}, valores: {} });
    expect(refreshSimulado).toHaveBeenCalledOnce();
  });

  it("não grava dado inválido e devolve o que foi digitado", async () => {
    const estado = await salvarOpcao("contratos", "registrar", ESTADO_INICIAL, formulario({ nome: "   " }));

    expect(prismaSimulado.contrato.create).not.toHaveBeenCalled();
    expect(estado).toEqual({ situacao: "erro", erros: { nome: MENSAGENS.preencha }, valores: { nome: "   " } });
    expect(refreshSimulado).not.toHaveBeenCalled();
  });

  it("transforma o nome repetido recusado pelo banco em aviso", async () => {
    prismaSimulado.contrato.create.mockRejectedValueOnce(erroDoBanco("P2002"));

    const estado = await salvarOpcao("contratos", "registrar", ESTADO_INICIAL, formulario({ nome: "ippuc" }));

    expect(estado.erros).toEqual({ nome: 'Já existe "IPPUC".' });
  });

  it("registra o tipo de serviço com o nome em Título e recusa o repetido", async () => {
    const estado = await salvarOpcao("tipos-servico", "registrar", ESTADO_INICIAL, formulario({ nome: " locação  de obras " }));

    expect(prismaSimulado.tipoServico.create).toHaveBeenCalledWith({
      data: { nome: "Locação De Obras", slug: "locacao-de-obras" },
    });
    expect(estado.situacao).toBe("sucesso");

    prismaSimulado.tipoServico.create.mockRejectedValueOnce(erroDoBanco("P2002"));
    const repetido = await salvarOpcao("tipos-servico", "registrar", ESTADO_INICIAL, formulario({ nome: "LOCAÇÃO DE OBRAS" }));
    expect(repetido.erros).toEqual({ nome: 'Já existe "LOCAÇÃO DE OBRAS".' });
  });

  it("no Editar, exige a opção escolhida e mostra todos os erros de uma vez", async () => {
    const estado = await salvarOpcao("contratos", "editar", ESTADO_INICIAL, formulario({ id: "", nome: "" }));

    expect(estado.erros).toEqual({ id: MENSAGENS.selecione, nome: MENSAGENS.preencha });
    expect(prismaSimulado.contrato.update).not.toHaveBeenCalled();
  });

  it("edita a opção escolhida e mantém os valores na tela", async () => {
    const estado = await salvarOpcao("contratos", "editar", ESTADO_INICIAL, formulario({ id: "7", nome: "pmc" }));

    expect(prismaSimulado.contrato.update).toHaveBeenCalledWith({ where: { id: 7 }, data: { nome: "PMC", slug: "pmc" } });
    expect(estado).toEqual({
      situacao: "sucesso",
      mensagem: "Edição concluída.",
      erros: {},
      valores: { id: "7", nome: "pmc" },
    });
  });

  it("grava a ligação com a tabela pai", async () => {
    await salvarOpcao(
      "equipamentos",
      "registrar",
      ESTADO_INICIAL,
      formulario({ categoriaEquipamentoId: "2", nome: "i93" }),
    );

    expect(prismaSimulado.equipamento.create).toHaveBeenCalledWith({
      data: { categoriaEquipamentoId: 2, nome: "i93", slug: "i93" },
    });
  });

  it("avisa quando a opção escolhida deixou de existir antes de salvar", async () => {
    prismaSimulado.equipamento.create.mockRejectedValueOnce(erroDoBanco("P2003"));
    const semPai = await salvarOpcao(
      "equipamentos",
      "registrar",
      ESTADO_INICIAL,
      formulario({ categoriaEquipamentoId: "2", nome: "i93" }),
    );
    expect(semPai.erros).toEqual({ categoriaEquipamentoId: MENSAGENS.selecione });

    prismaSimulado.contrato.update.mockRejectedValueOnce(erroDoBanco("P2025"));
    const semRegistro = await salvarOpcao("contratos", "editar", ESTADO_INICIAL, formulario({ id: "7", nome: "pmc" }));
    expect(semRegistro.erros).toEqual({ id: MENSAGENS.selecione });
  });

  it("quando o banco falha de um jeito que não sabe apontar, avisa na tela, mantém o que foi digitado e registra o detalhe no servidor", async () => {
    const registroErro = vi.spyOn(console, "error").mockImplementation(() => {});
    const erro = new Error("conexão perdida");
    prismaSimulado.contrato.create.mockRejectedValueOnce(erro);

    const estado = await salvarOpcao("contratos", "registrar", ESTADO_INICIAL, formulario({ nome: "ippuc" }));

    expect(estado).toEqual({ situacao: "erro", mensagem: MENSAGENS_FALHA.salvar, erros: {}, valores: { nome: "ippuc" } });
    expect(registroErro).toHaveBeenCalledWith(expect.any(String), erro);
    registroErro.mockRestore();
  });

  it("recusa tabela que não existe, inclusive nomes herdados de objeto", async () => {
    for (const chave of ["usuarios", "constructor", "toString"]) {
      await expect(salvarOpcao(chave, "registrar", ESTADO_INICIAL, formulario({ nome: "x" }))).rejects.toThrow(
        "Tabela de opções desconhecida",
      );
    }
  });
});

describe("salvarOpcao — login", () => {
  it("quando a sessão terminou, avisa na tela, mantém o que foi digitado e não grava nada", async () => {
    vi.clearAllMocks();
    sairDoLogin();

    const estado = await salvarOpcao("contratos", "registrar", ESTADO_INICIAL, formulario({ nome: "ippuc" }));

    expect(estado).toEqual({
      situacao: "erro",
      mensagem: MENSAGENS_FALHA.sessaoEncerrada,
      erros: {},
      valores: { nome: "ippuc" },
    });
    expect(prismaSimulado.contrato.create).not.toHaveBeenCalled();
  });
});

describe("salvarOpcao — páginas de consulta", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Cada opção aparece nas páginas de um assunto: renomear um contrato muda o que Templates mostra.
  it.each([
    ["tipos-elemento", MARCADORES_CACHE.elementos],
    ["categorias-elemento", MARCADORES_CACHE.elementos],
    ["softwares", MARCADORES_CACHE.tutoriais],
    ["categorias-tutorial", MARCADORES_CACHE.tutoriais],
    ["contratos", MARCADORES_CACHE.templates],
    ["atividades", MARCADORES_CACHE.templates],
    ["tipos-arquivo", MARCADORES_CACHE.templates],
    ["categorias-equipamento", MARCADORES_CACHE.procedimentos],
    ["equipamentos", MARCADORES_CACHE.procedimentos],
  ])("salvar em %s renova as páginas de %s", async (tabela, marcador) => {
    const pai = { "categorias-tutorial": { softwareId: "1" }, equipamentos: { categoriaEquipamentoId: "1" } };
    const campos = { nome: "Novo Nome", ...pai[tabela as keyof typeof pai] };

    const estado = await salvarOpcao(tabela, "registrar", ESTADO_INICIAL, formulario(campos));

    expect(estado.situacao).toBe("sucesso");
    expect(updateTagSimulado).toHaveBeenCalledExactlyOnceWith(marcador);
  });

  // Os tipos de serviço só aparecem nas OS, dentro do admin: nenhuma página de consulta precisa ser renovada.
  it("salvar um tipo de serviço não renova nenhuma página de consulta, mas atualiza a tela", async () => {
    const estado = await salvarOpcao("tipos-servico", "registrar", ESTADO_INICIAL, formulario({ nome: "Topografia" }));

    expect(estado.situacao).toBe("sucesso");
    expect(updateTagSimulado).not.toHaveBeenCalled();
    expect(refreshSimulado).toHaveBeenCalledOnce();
  });

  it("não renova nada quando a gravação não acontece", async () => {
    await salvarOpcao("contratos", "registrar", ESTADO_INICIAL, formulario({ nome: "   " }));

    expect(updateTagSimulado).not.toHaveBeenCalled();
  });
});
