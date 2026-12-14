"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { IconeFoto, IconeSimbolo, IconeVideo } from "@/components/Icones";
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

// A caixa só segue a proporção da imagem depois que ela carrega (antes disso o tamanho é desconhecido). Até lá, ou
// se o link estiver quebrado, fica deitada como a dos vídeos, para a página não pular de uma caixa vazia para a imagem.
function ImagemGaleria({ midia }: { midia: Midia }) {
  const refImagem = useRef<HTMLImageElement>(null);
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
      <a href={midia.link} target="_blank" rel="noopener noreferrer" className={carregada ? "block" : "block size-full"}>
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
      </a>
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
