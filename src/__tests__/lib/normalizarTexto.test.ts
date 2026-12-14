import { describe, expect, it } from "vitest";
import { normalizarTexto } from "@/lib/normalizarTexto";

describe("normalizarTexto (busca)", () => {
  it("tira acentos, maiúsculas e espaços das pontas, para 'onibus' encontrar 'Ônibus'", () => {
    expect(normalizarTexto("  Ônibus ")).toBe("onibus");
    expect(normalizarTexto("CAIXA DE INSPEÇÃO")).toBe("caixa de inspecao");
  });

  it("trata igual o acento digitado separado da letra (comum em textos colados)", () => {
    expect(normalizarTexto("Ônibus")).toBe(normalizarTexto("Ônibus"));
  });

  it("mantém números e símbolos que fazem parte de códigos", () => {
    expect(normalizarTexto("PTO-BUS 2/3")).toBe("pto-bus 2/3");
  });
});
