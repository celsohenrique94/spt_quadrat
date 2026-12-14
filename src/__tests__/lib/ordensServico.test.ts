import { describe, expect, it } from "vitest";
import {
  calcularDataPrazo,
  compararComPrazo,
  formatarCep,
  formatarCpfCnpj,
  formatarData,
  formatarTelefone,
  lerCopiaFinal,
  lerDataIso,
  montarCopiaFinal,
  montarEnderecoPadronizado,
  ROTULOS_SITUACAO,
  situacaoPermiteEdicao,
  UFS,
} from "@/lib/ordensServico";

const ORDEM_COMPLETA = {
  id: 37,
  dataInicio: new Date("2026-12-14T00:00:00Z"),
  prazoDias: 20,
  equipe: "João e Pedro",
  descricao: "Levantamento do lote 4.",
  observacao: null,
  // O banco devolve também o id; a cópia guarda só os dados.
  cliente: { id: 5, cpfCnpj: "52998224725", nome: "João da Silva", contato: null, telefone: "41999998888", email: null },
  endereco: { id: 8, endereco: "Rua XV, 100", bairro: "Centro", cidade: "Curitiba", uf: "PR", cep: "80020000" },
  tipoServico: { id: 1, nome: "Topografia" },
  equipamentos: [{ categoriaEquipamento: { nome: "GNSS" } }, { categoriaEquipamento: { nome: "Estação Total" } }],
};

describe("situação", () => {
  it("só a OS em andamento pode ser editada", () => {
    expect(situacaoPermiteEdicao("EM_ANDAMENTO")).toBe(true);
    expect(situacaoPermiteEdicao("CONCLUIDA")).toBe(false);
    expect(situacaoPermiteEdicao("CANCELADA")).toBe(false);
  });

  it("tem um nome para mostrar na tela", () => {
    expect(ROTULOS_SITUACAO).toEqual({ EM_ANDAMENTO: "Em andamento", CONCLUIDA: "Concluída", CANCELADA: "Cancelada" });
  });
});

describe("UFS", () => {
  it("lista as 27 siglas, sem repetir", () => {
    expect(new Set(UFS).size).toBe(27);
  });
});

describe("montarEnderecoPadronizado", () => {
  const ENDERECO = { endereco: "Rua São Bento, 100", bairro: "Centro", cidade: "São José dos Pinhais", uf: "PR", cep: "83005000" };

  it("tira acentos, maiúsculas e espaços sobrando", () => {
    expect(montarEnderecoPadronizado(ENDERECO)).toBe("rua sao bento, 100|centro|sao jose dos pinhais|pr|83005000");
  });

  it("o mesmo endereço escrito de outro jeito dá o mesmo resultado", () => {
    const outraEscrita = { ...ENDERECO, endereco: "  RUA SAO  BENTO, 100 ", cidade: "sao josé DOS pinhais" };
    expect(montarEnderecoPadronizado(outraEscrita)).toBe(montarEnderecoPadronizado(ENDERECO));
  });

  it("o mesmo texto dividido de outro jeito entre os campos é outro endereço", () => {
    const primeiro = { ...ENDERECO, endereco: "Rua Colônia", bairro: "Murici Alto" };
    const segundo = { ...ENDERECO, endereco: "Rua Colônia Murici", bairro: "Alto" };
    expect(montarEnderecoPadronizado(primeiro)).not.toBe(montarEnderecoPadronizado(segundo));
  });

  it("cabe na coluna (300) com todos os campos no tamanho máximo", () => {
    const maximo = { endereco: "a".repeat(100), bairro: "b".repeat(50), cidade: "c".repeat(100), uf: "PR", cep: "83005000" };
    expect(montarEnderecoPadronizado(maximo).length).toBeLessThanOrEqual(300);
  });
});

describe("calcularDataPrazo", () => {
  it("soma os dias corridos, atravessando mês e ano", () => {
    expect(calcularDataPrazo(new Date("2026-12-14T00:00:00Z"), 20)).toEqual(new Date("2027-01-03T00:00:00Z"));
  });

  it("considera o 29 de fevereiro do ano bissexto", () => {
    expect(calcularDataPrazo(new Date("2028-02-28T00:00:00Z"), 1)).toEqual(new Date("2028-02-29T00:00:00Z"));
  });

  it("não altera a data de início", () => {
    const inicio = new Date("2026-12-14T00:00:00Z");
    calcularDataPrazo(inicio, 5);
    expect(inicio).toEqual(new Date("2026-12-14T00:00:00Z"));
  });
});

describe("montarCopiaFinal", () => {
  it("na conclusão, guarda a OS inteira com o tempo de serviço e os nomes, sem os ids", () => {
    expect(montarCopiaFinal(ORDEM_COMPLETA, { situacao: "CONCLUIDA", tempoServicoDias: 15 })).toEqual({
      numero: 37,
      situacao: "CONCLUIDA",
      dataInicio: "2026-12-14",
      prazoDias: 20,
      tempoServicoDias: 15,
      equipe: "João e Pedro",
      descricao: "Levantamento do lote 4.",
      observacao: null,
      cliente: { cpfCnpj: "52998224725", nome: "João da Silva", contato: null, telefone: "41999998888", email: null },
      endereco: { endereco: "Rua XV, 100", bairro: "Centro", cidade: "Curitiba", uf: "PR", cep: "80020000" },
      tipoServico: "Topografia",
      // Em ordem alfabética, sem misturar acentos.
      equipamentos: ["Estação Total", "GNSS"],
    });
  });

  it("no cancelamento, guarda a OS sem tempo de serviço", () => {
    const copia = montarCopiaFinal(ORDEM_COMPLETA, { situacao: "CANCELADA" });
    expect(copia.situacao).toBe("CANCELADA");
    expect(copia.tempoServicoDias).toBeNull();
  });

  it("a cópia montada é lida de volta igual", () => {
    const copia = montarCopiaFinal(ORDEM_COMPLETA, { situacao: "CONCLUIDA", tempoServicoDias: 15 });
    expect(lerCopiaFinal(JSON.parse(JSON.stringify(copia)))).toEqual(copia);
  });
});

describe("lerCopiaFinal", () => {
  const COPIA = montarCopiaFinal(ORDEM_COMPLETA, { situacao: "CONCLUIDA", tempoServicoDias: 15 });

  it.each([
    ["sem o cliente", { ...COPIA, cliente: undefined }],
    ["com a situação Em andamento", { ...COPIA, situacao: "EM_ANDAMENTO" }],
    ["com data fora do formato", { ...COPIA, dataInicio: "14/12/2026" }],
    ["com número em texto", { ...COPIA, numero: "37" }],
    ["que não é objeto", [COPIA]],
    ["vazia", null],
  ])("devolve null para cópia %s, em vez de quebrar a tela", (_caso, copia) => {
    expect(lerCopiaFinal(copia)).toBeNull();
  });
});

describe("compararComPrazo", () => {
  it("diz quantos dias antes ou depois do prazo, no singular e no plural", () => {
    expect(compararComPrazo(15, 20)).toBe("5 dias antes do prazo");
    expect(compararComPrazo(19, 20)).toBe("1 dia antes do prazo");
    expect(compararComPrazo(20, 20)).toBe("no prazo");
    expect(compararComPrazo(21, 20)).toBe("1 dia depois do prazo");
    expect(compararComPrazo(30, 20)).toBe("10 dias depois do prazo");
  });
});

describe("formatação para a tela", () => {
  it("CPF, CNPJ numérico e CNPJ alfanumérico", () => {
    expect(formatarCpfCnpj("52998224725")).toBe("529.982.247-25");
    expect(formatarCpfCnpj("11222333000181")).toBe("11.222.333/0001-81");
    expect(formatarCpfCnpj("12ABC34501DE35")).toBe("12.ABC.345/01DE-35");
    // Tamanho inesperado aparece como está, sem esconder nada.
    expect(formatarCpfCnpj("123")).toBe("123");
  });

  it("telefone fixo (10 números) e celular (11 números)", () => {
    expect(formatarTelefone("4133334444")).toBe("(41) 3333-4444");
    expect(formatarTelefone("41999998888")).toBe("(41) 99999-8888");
  });

  it("CEP", () => {
    expect(formatarCep("80020000")).toBe("80020-000");
  });

  it("a data não muda de dia por causa do fuso de quem vê", () => {
    expect(formatarData(lerDataIso("2026-12-14"))).toBe("14/12/2026");
    expect(formatarData(lerDataIso("2027-01-01"))).toBe("01/01/2027");
  });
});
