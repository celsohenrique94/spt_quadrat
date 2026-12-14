import { describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { codigoErroPrisma, constraintRecusada } from "@/lib/errosBanco";

function recusaDoBanco(codigo: string, meta?: Record<string, unknown>) {
  return new Prisma.PrismaClientKnownRequestError("recusado pelo banco", { code: codigo, clientVersion: "7.10.1", meta });
}

describe("codigoErroPrisma", () => {
  it("lê o código de uma recusa do banco", () => {
    expect(codigoErroPrisma(recusaDoBanco("P2002"))).toBe("P2002");
  });

  it("não inventa código para falhas que não são recusas do banco", () => {
    for (const falha of [new Error("conexão perdida"), "texto", null, undefined, { code: "P2002" }]) {
      expect(codigoErroPrisma(falha)).toBeUndefined();
    }
  });
});

describe("constraintRecusada", () => {
  it("lê o nome da regra recusada no formato que o adaptador do PostgreSQL informa", () => {
    const erro = recusaDoBanco("P2003", {
      driverAdapterError: { cause: { constraint: { index: "fk_templates_materiais_contrato" } } },
    });

    expect(constraintRecusada(erro)).toBe("fk_templates_materiais_contrato");
  });

  it("devolve vazio quando a recusa não informa a regra ou informa num formato inesperado", () => {
    const semDetalhe = recusaDoBanco("P2002");
    const semCausa = recusaDoBanco("P2002", { driverAdapterError: {} });
    const nomeQueNaoETexto = recusaDoBanco("P2002", { driverAdapterError: { cause: { constraint: { index: 42 } } } });
    const formatoAntigo = recusaDoBanco("P2002", { target: ["slug"] });

    for (const erro of [semDetalhe, semCausa, nomeQueNaoETexto, formatoAntigo]) {
      expect(constraintRecusada(erro)).toBeUndefined();
    }
  });

  it("devolve vazio para falhas que não são recusas do banco", () => {
    expect(constraintRecusada(new Error("conexão perdida"))).toBeUndefined();
    expect(constraintRecusada(undefined)).toBeUndefined();
  });
});
