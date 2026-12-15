"use client";

import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import { IconeFechar, IconeFoto, IconeSimbolo, IconeVideo } from "@/components/Icones";
import { VideoYoutube } from "@/components/VideoYoutube";
import { linkMiniatura } from "@/lib/imagens";

type TipoMidia = "foto" | "video" | "simbolo";

export interface Midia {
  tipo: TipoMidia;
  rotulo: string;
  link: string;
}

const ICONES_MIDIA = {
  foto: IconeFoto,
  video: IconeVideo,
  simbolo: IconeSimbolo,
};

// Usa o mesmo link da miniatura, que o navegador já baixou: a foto amplia na hora, mesmo com sinal fraco.
function ImagemAmpliada({ midia, refJanela }: { midia: Midia; refJanela: RefObject<HTMLDialogElement | null> }) {
  const fechar = () => refJanela.current?.close();

  // No celular, o Voltar do aparelho esconde o detalhe com a janela dentro. Aberta e escondida, ela continuaria
  // bloqueando o resto da página.
  useEffect(() => {
    const fecharAoVoltar = () => refJanela.current?.close();
    window.addEventListener("popstate", fecharAoVoltar);
    return () => window.removeEventListener("popstate", fecharAoVoltar);
  }, [refJanela]);

  return (
    <dialog
      ref={refJanela}
      aria-label={midia.rotulo}
      // O clique no fundo escuro chega ao próprio <dialog>; o clique na imagem, ao que está dentro dele.
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) fechar();
      }}
      className="overflow-hidden w-fit max-w-none max-h-none m-auto bg-sutil rounded-lg backdrop:bg-black/80"
    >
      <div className="relative grid place-items-center min-w-44 min-h-44">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={linkMiniatura(midia.link)}
          alt={midia.rotulo}
          loading="lazy"
          className="block max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)]"
        />
        <button
          type="button"
          aria-label="Fechar imagem"
          onClick={fechar}
          className="absolute top-2 right-2 grid place-items-center size-11 text-white bg-black/70 rounded-full cursor-pointer transition-colors hover:bg-black"
        >
          <IconeFechar className="size-5.5" />
        </button>
      </div>
    </dialog>
  );
}

// A caixa só segue a proporção da imagem depois que ela carrega (antes disso o tamanho é desconhecido). Até lá, ou
// se o link estiver quebrado, fica deitada como a dos vídeos, para a página não pular de uma caixa vazia para a imagem.
function ImagemGaleria({ midia }: { midia: Midia }) {
  const refImagem = useRef<HTMLImageElement>(null);
  const refJanela = useRef<HTMLDialogElement>(null);
  const [carregada, definirCarregada] = useState(false);

  // A imagem pode terminar de carregar antes de o React assumir a página, e aí o onLoad não dispara.
  const conferirSeJaCarregou = useEffectEvent(() => {
    const imagem = refImagem.current;
    if (imagem?.complete && imagem.naturalWidth > 0) definirCarregada(true);
  });

  useEffect(() => {
    conferirSeJaCarregou();
  }, []);

  return (
    <div
      className={`overflow-hidden ${carregada ? "w-fit max-w-full" : "aspect-16/10"} bg-sutil border border-linha rounded-lg`}
    >
      <button
        type="button"
        aria-label={`Ampliar: ${midia.rotulo}`}
        disabled={!carregada}
        onClick={() => refJanela.current?.showModal()}
        className={carregada ? "block cursor-pointer" : "block size-full"}
      >
        {/* <img> comum, e não o next/image: o link pode ser de qualquer site, e o next/image só
            aceita os domínios configurados. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={refImagem}
          src={linkMiniatura(midia.link)}
          alt={midia.rotulo}
          loading="lazy"
          onLoad={() => definirCarregada(true)}
          className={carregada ? "block max-w-full max-h-100" : "size-full object-contain"}
        />
      </button>
      <ImagemAmpliada midia={midia} refJanela={refJanela} />
    </div>
  );
}

export function GaleriaMidias({ midias }: { midias: Midia[] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-3">
      {midias.map((midia) => {
        const Icone = ICONES_MIDIA[midia.tipo];

        return (
          <figure key={midia.rotulo} className="flex flex-col gap-1.5">
            {midia.tipo === "video" ? (
              <div className="overflow-hidden aspect-16/10 bg-sutil border border-linha rounded-lg">
                <VideoYoutube link={midia.link} titulo={midia.rotulo} />
              </div>
            ) : (
              <ImagemGaleria midia={midia} />
            )}
            <figcaption className="flex items-center gap-1.5 text-[13px] font-medium text-suave">
              <Icone className="size-4" />
              {midia.rotulo}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
