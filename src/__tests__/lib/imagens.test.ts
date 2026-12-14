import { describe, expect, it } from "vitest";
import { MENSAGENS_IMAGEM, TAMANHO_MAXIMO_IMAGEM, linkMiniatura, problemaNaImagem } from "@/lib/imagens";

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

describe("linkMiniatura", () => {
  it("pede ao Cloudinary a imagem reduzida e no formato mais leve", () => {
    expect(linkMiniatura("https://res.cloudinary.com/quadrat/image/upload/v1797204280/imagens/poste.jpg")).toBe(
      "https://res.cloudinary.com/quadrat/image/upload/f_auto,q_auto,w_1200,c_limit/v1797204280/imagens/poste.jpg",
    );
  });

  it.each([
    ["imagem de outro site", "https://x.dev/image/upload/poste.jpg"],
    ["vídeo do Cloudinary", "https://res.cloudinary.com/quadrat/video/upload/v1/passo.mp4"],
    ["texto que não é link", "foto do poste"],
  ])("deixa como está: %s", (_caso, link) => {
    expect(linkMiniatura(link)).toBe(link);
  });
});
