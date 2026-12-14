import { describe, expect, it } from "vitest";
import { cpfCnpjValido, limparCpfCnpj } from "@/lib/cpfCnpj";

describe("limparCpfCnpj", () => {
  it("tira a pontuação e os espaços e põe as letras em maiúsculas", () => {
    expect(limparCpfCnpj(" 529.982.247-25 ")).toBe("52998224725");
    expect(limparCpfCnpj("11.222.333/0001-81")).toBe("11222333000181");
    expect(limparCpfCnpj("12.abc.345/01de-35")).toBe("12ABC34501DE35");
  });
});

describe("cpfCnpjValido", () => {
  it.each([
    ["CPF", "52998224725"],
    // Quando o resto da conta é 0 ou 1, o dígito verificador é 0.
    ["CPF com o 1º dígito verificador 0", "10000000108"],
    ["CPF com o 2º dígito verificador 0", "10000000280"],
    ["CNPJ só com números", "11222333000181"],
    ["CNPJ com o 1º dígito verificador 0", "11222333000009"],
    ["CNPJ com o 2º dígito verificador 0", "11222333001820"],
    // Exemplo oficial da Receita para o CNPJ alfanumérico: 12.ABC.345/01DE-35.
    ["CNPJ alfanumérico", "12ABC34501DE35"],
  ])("aceita %s válido", (_tipo, documento) => {
    expect(cpfCnpjValido(documento)).toBe(true);
  });

  it.each([
    ["CPF com o 1º dígito verificador errado", "52998224735"],
    ["CPF com o 2º dígito verificador errado", "52998224726"],
    ["CPF com todos os números iguais", "11111111111"],
    ["CNPJ com dígito verificador errado", "11222333000182"],
    ["CNPJ com todos os números iguais", "00000000000000"],
    ["CNPJ alfanumérico com dígito errado", "12ABC34501DE36"],
    ["CNPJ alfanumérico com letra no dígito verificador", "12ABC34501DE3A"],
    ["CPF com letra", "5299822472A"],
    ["tamanho de CPF incompleto", "5299822472"],
    ["tamanho entre CPF e CNPJ", "529982247250"],
    ["CNPJ com 15 caracteres", "112223330001810"],
    ["vazio", ""],
  ])("recusa %s", (_caso, documento) => {
    expect(cpfCnpjValido(documento)).toBe(false);
  });
});
