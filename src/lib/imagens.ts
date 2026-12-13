// Regras do envio de imagens ao Cloudinary, usadas na tela (antes de enviar) e no servidor (antes de
// repassar ao Cloudinary).

export const TAMANHO_MAXIMO_IMAGEM = 5 * 1024 * 1024;

export const TIPOS_IMAGEM_ACEITOS = ["image/jpeg", "image/png", "image/webp"];

export const MENSAGENS_IMAGEM = {
  enviando: "Enviando imagem…",
  tipoInvalido: "Use uma imagem JPG, PNG ou WebP.",
  grande: "Use uma imagem de até 5 MB.",
  falhaEnvio: "Não foi possível enviar a imagem. Tente de novo.",
};

export type ResultadoEnvioImagem = { link: string } | { erro: string };

export function problemaNaImagem(arquivo: File) {
  if (!TIPOS_IMAGEM_ACEITOS.includes(arquivo.type)) return MENSAGENS_IMAGEM.tipoInvalido;
  if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) return MENSAGENS_IMAGEM.grande;
  return undefined;
}
