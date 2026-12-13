import { describe, expect, it } from "vitest";
import { MENSAGENS_IMAGEM, TAMANHO_MAXIMO_IMAGEM, problemaNaImagem } from "@/lib/imagens";

function arquivo(tipo: string, tamanho = 10) {
  return new File([new Uint8Array(tamanho)], "foto", { type: tipo });
}

describe("problemaNaImagem", () => {
  it.each(["image/jpeg", "image/png", "image/webp"])("aceita %s", (tipo) => {
    expect(problemaNaImagem(arquivo(tipo))).toBeUndefined();
  });

  it.each(["image/gif", "image/svg+xml", "application/pdf", ""])("recusa o tipo %j", (tipo) => {
    expect(problemaNaImagem(arquivo(tipo))).toBe(MENSAGENS_IMAGEM.tipoInvalido);
  });

  it("aceita exatamente 5 MB e recusa 1 byte a mais", () => {
    expect(problemaNaImagem(arquivo("image/png", TAMANHO_MAXIMO_IMAGEM))).toBeUndefined();
    expect(problemaNaImagem(arquivo("image/png", TAMANHO_MAXIMO_IMAGEM + 1))).toBe(MENSAGENS_IMAGEM.grande);
  });
});
