import { describe, expect, it } from "vitest";
import {
  gerarSlug,
  tratarLimpeza,
  tratarMaiusculas,
  tratarPadraoCodigo,
  tratarSoAsPontas,
  tratarTitulo,
} from "@/lib/tratamentoTexto";

// "á" escrito como "a" + acento separado, como chega de alguns teclados e cópias.
const AGUA_DECOMPOSTA = "água";

describe("tratarLimpeza", () => {
  it("tira espaços das pontas e deixa um só entre as palavras, inclusive tabs e quebras de linha", () => {
    expect(tratarLimpeza("  Civil   3D ")).toBe("Civil 3D");
    expect(tratarLimpeza("Civil\t\n 3D")).toBe("Civil 3D");
  });

  it("devolve vazio quando só há espaços", () => {
    expect(tratarLimpeza("   ")).toBe("");
  });
});

describe("tratarTitulo", () => {
  it.each([
    [" drenagem  pluvial", "Drenagem Pluvial"],
    ["gnss", "Gnss"],
    ["GNSS", "GNSS"],
    ["meio-fio", "Meio-Fio"],
    ["d'água", "D'Água"],
    ["ponto de ônibus", "Ponto De Ônibus"],
    ["poço 3d", "Poço 3D"],
    ["GNSS rtk", "GNSS Rtk"],
    ["drENAGEM", "Drenagem"],
    ["PV-GÁS", "PV-GÁS"],
  ])("%j vira %j", (digitado, esperado) => {
    expect(tratarTitulo(digitado)).toBe(esperado);
  });

  it("não trata o acento separado como fim de palavra", () => {
    expect(tratarTitulo(AGUA_DECOMPOSTA)).toBe("Água");
  });
});

describe("tratarMaiusculas", () => {
  it("limpa e põe tudo em maiúsculas, mantendo o hífen", () => {
    expect(tratarMaiusculas(" ippuc ")).toBe("IPPUC");
    expect(tratarMaiusculas("smop-opo")).toBe("SMOP-OPO");
  });
});

describe("tratarPadraoCodigo", () => {
  it.each([
    [" pv-gás ", "PV GAS"],
    ["mf_i", "MF I"],
    ["pst  qd", "PST QD"],
    ["poço", "POCO"],
    ["pv - gás", "PV GAS"],
  ])("%j vira %j", (digitado, esperado) => {
    expect(tratarPadraoCodigo(digitado)).toBe(esperado);
  });
});

describe("tratarSoAsPontas", () => {
  it("tira só os espaços das pontas, sem emendar parágrafos", () => {
    expect(tratarSoAsPontas("  Primeiro parágrafo.\n\nSegundo  parágrafo.  ")).toBe(
      "Primeiro parágrafo.\n\nSegundo  parágrafo.",
    );
  });
});

describe("gerarSlug", () => {
  it("gera o mesmo slug para grafias diferentes, o que impede duplicatas", () => {
    const slugs = ["Superfície", "superficie", "SUPERFÍCIE", " super  fície "].map(gerarSlug);
    expect(slugs.slice(0, 3)).toEqual(["superficie", "superficie", "superficie"]);
    expect(slugs[3]).toBe("super-ficie");
  });

  it("troca qualquer sequência de símbolos por um só hífen e tira hífens das pontas", () => {
    expect(gerarSlug("Criar Superfície")).toBe("criar-superficie");
    expect(gerarSlug("  --Civil 3D!! ")).toBe("civil-3d");
    expect(gerarSlug("SMOP-OPO / Água")).toBe("smop-opo-agua");
  });

  it("devolve vazio quando não há letra nem número", () => {
    expect(gerarSlug("!!!")).toBe("");
  });

  it("trata o acento separado igual ao acento junto", () => {
    expect(gerarSlug(AGUA_DECOMPOSTA)).toBe("agua");
  });
});
