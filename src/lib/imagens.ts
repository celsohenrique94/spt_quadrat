// Regras do envio de imagens ao Cloudinary, usadas na tela (antes de enviar) e no servidor (antes de
// repassar ao Cloudinary).

export const TAMANHO_MAXIMO_IMAGEM = 5 * 1024 * 1024;

export const TIPOS_IMAGEM_ACEITOS = ["image/jpeg", "image/png", "image/webp"];

export const MENSAGENS_IMAGEM = {
  enviando: "Enviando imagem…",
  tipoInvalido: "Use uma imagem JPG, PNG ou WebP.",
  grande: "Use uma imagem de até 5 MB.",
  falhaEnvio: "Não foi possível enviar a imagem. Tente de novo.",
  sessaoEncerrada: "Sua sessão terminou. Entre de novo em outra aba e depois envie a imagem.",
};

export type ResultadoEnvioImagem = { link: string } | { erro: string };

export function problemaNaImagem(arquivo: File) {
  if (!TIPOS_IMAGEM_ACEITOS.includes(arquivo.type)) return MENSAGENS_IMAGEM.tipoInvalido;
  if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) return MENSAGENS_IMAGEM.grande;
  return undefined;
}

// Miniatura das páginas de consulta: o Cloudinary entrega a imagem reduzida (até 1200 px de largura, sem
// aumentar as menores) e no formato e na qualidade mais leves para cada navegador, então uma foto grande
// tirada no celular não pesa na página. Links de outros sites ficam como estão.
const TRANSFORMACAO_MINIATURA = "f_auto,q_auto,w_1200,c_limit";

export function linkMiniatura(link: string) {
  if (!URL.canParse(link)) return link;
  const endereco = new URL(link);
  // Endereço do Cloudinary: /<conta>/image/upload/<arquivo>.
  const [, , tipo, entrega] = endereco.pathname.split("/");
  const imagemDoCloudinary = endereco.hostname === "res.cloudinary.com" && tipo === "image" && entrega === "upload";
  return imagemDoCloudinary ? link.replace("/image/upload/", `/image/upload/${TRANSFORMACAO_MINIATURA}/`) : link;
}
