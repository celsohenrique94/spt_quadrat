"use server";

import { auth } from "@clerk/nextjs/server";
import { v2 as cloudinary } from "cloudinary";
import { MENSAGENS_IMAGEM, problemaNaImagem, type ResultadoEnvioImagem } from "@/lib/imagens";

const PASTA_IMAGENS = "imagens";

export async function enviarImagem(formulario: FormData): Promise<ResultadoEnvioImagem> {
  // Só quem entrou no painel pode enviar. As páginas também são protegidas (src/proxy.ts), mas a ação pode
  // ser chamada direto, sem passar pela página. Se a sessão terminou, a tela mostra o aviso em vez de quebrar.
  const { userId } = await auth();
  if (!userId) return { erro: MENSAGENS_IMAGEM.sessaoEncerrada };
  const arquivo = formulario.get("imagem");
  if (!(arquivo instanceof File)) return { erro: MENSAGENS_IMAGEM.tipoInvalido };
  // A tela já confere, mas o servidor confere de novo: o envio pode não ter vindo da tela.
  const problema = problemaNaImagem(arquivo);
  if (problema) return { erro: problema };

  try {
    // A chave secreta só existe no servidor; o navegador nunca a recebe.
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    const conteudo = Buffer.from(await arquivo.arrayBuffer()).toString("base64");
    const resposta = await cloudinary.uploader.upload(`data:${arquivo.type};base64,${conteudo}`, {
      folder: PASTA_IMAGENS,
      resource_type: "image",
      // O tipo informado pelo navegador pode ser falso; o Cloudinary confere o formato real do arquivo.
      allowed_formats: ["jpg", "png", "webp"],
    });
    return { link: resposta.secure_url };
  } catch (erro) {
    // Falha de rede ou recusa do Cloudinary: a tela mostra a mensagem, e o detalhe fica no log do servidor.
    console.error("Falha ao enviar a imagem ao Cloudinary:", erro);
    return { erro: MENSAGENS_IMAGEM.falhaEnvio };
  }
}
