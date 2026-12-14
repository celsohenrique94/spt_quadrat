"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { enviarImagem } from "@/app/admin/acoesImagem";
import { CampoTexto } from "@/components/CampoFormulario";
import { MENSAGENS_IMAGEM, TIPOS_IMAGEM_ACEITOS, problemaNaImagem } from "@/lib/imagens";

const CLASSES_BOTAO_ENVIAR =
  "inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-marca whitespace-nowrap bg-marca-clara border border-marca-borda rounded-md cursor-pointer transition-colors hover:border-marca disabled:opacity-60 disabled:cursor-wait";

interface PropriedadesCampoImagem {
  id: string;
  nome: string;
  rotulo: string;
  exemplo?: string;
  opcional?: boolean;
  valorInicial?: string;
  erro?: string;
  ocupaLinhaInteira?: boolean;
}

// Link de imagem com envio ao Cloudinary: ao escolher o arquivo, ele sobe na hora e o link entra
// sozinho no campo. Colar o link continua valendo.
export function CampoImagem({ valorInicial = "", erro, ocupaLinhaInteira, ...campo }: PropriedadesCampoImagem) {
  const [link, definirLink] = useState(valorInicial);
  const [enviando, definirEnviando] = useState(false);
  const [erroEnvio, definirErroEnvio] = useState<string>();
  const [linkSemPrevia, definirLinkSemPrevia] = useState<string>();
  const seletorArquivo = useRef<HTMLInputElement>(null);
  const refLink = useRef<HTMLInputElement>(null);

  const exibirPrevia = /^https?:\/\/\S+$/.test(link) && link !== linkSemPrevia;

  // Link digitado antes de a página carregar (internet lenta): o React não viu a digitação e, ao desenhar a tela
  // de novo, voltaria ao link antigo. Por isso o link é lido do campo quando a página fica pronta.
  const lerLinkDoCampo = useEffectEvent(() => {
    if (refLink.current) definirLink(refLink.current.value);
  });
  useEffect(() => {
    lerLinkDoCampo();
  }, []);

  async function enviarArquivo(arquivo: File) {
    const problema = problemaNaImagem(arquivo);
    if (problema) {
      definirErroEnvio(problema);
      return;
    }
    definirEnviando(true);
    definirErroEnvio(undefined);
    try {
      const dados = new FormData();
      dados.append("imagem", arquivo);
      const resultado = await enviarImagem(dados);
      if ("link" in resultado) definirLink(resultado.link);
      else definirErroEnvio(resultado.erro);
    } catch {
      // Sem conexão com o servidor: a ação nem chegou a responder.
      definirErroEnvio(MENSAGENS_IMAGEM.falhaEnvio);
    } finally {
      definirEnviando(false);
    }
  }

  return (
    <div className={`flex flex-col gap-2 ${ocupaLinhaInteira ? "sm:col-span-2" : ""}`}>
      <CampoTexto
        {...campo}
        ref={refLink}
        tipo="url"
        valor={link}
        aoMudar={(novoLink) => {
          definirLink(novoLink);
          definirErroEnvio(undefined);
        }}
        erro={erroEnvio ?? erro}
      />

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button
          type="button"
          onClick={() => seletorArquivo.current?.click()}
          disabled={enviando}
          className={CLASSES_BOTAO_ENVIAR}
        >
          {enviando ? MENSAGENS_IMAGEM.enviando : "Enviar imagem"}
        </button>
        <span className="text-[13px] text-suave">JPG, PNG ou WebP até 5 MB, ou cole o link acima.</span>
      </div>

      {/* Sem `name`: o arquivo não vai junto com o formulário, só o link. */}
      <input
        ref={seletorArquivo}
        id={`${campo.id}-arquivo`}
        type="file"
        accept={TIPOS_IMAGEM_ACEITOS.join(",")}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(evento) => {
          const arquivo = evento.target.files?.[0];
          // Limpa a escolha para que o mesmo arquivo possa ser escolhido de novo.
          evento.target.value = "";
          if (arquivo) void enviarArquivo(arquivo);
        }}
      />

      {exibirPrevia && (
        // <img> comum, e não o next/image: a prévia mostra qualquer link colado, de qualquer site, e o
        // next/image só aceita os domínios configurados.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={link}
          alt={`Prévia: ${campo.rotulo}`}
          onError={() => definirLinkSemPrevia(link)}
          className="self-start w-auto max-h-40 bg-sutil border border-linha rounded-md"
        />
      )}
    </div>
  );
}
