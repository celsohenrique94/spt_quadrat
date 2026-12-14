"use client";

import { useState } from "react";
import { IconeVideo } from "@/components/Icones";
import { idVideoYoutube } from "@/lib/videoYoutube";

interface PropriedadesVideoYoutube {
  link: string;
  titulo: string;
}

// Mostra só a capa do vídeo (uma imagem leve); o player do YouTube, que é pesado, só carrega quando a
// pessoa toca. O youtube-nocookie.com só grava cookies depois do play.
export function VideoYoutube({ link, titulo }: PropriedadesVideoYoutube) {
  const [tocando, definirTocando] = useState(false);
  const idVideo = idVideoYoutube(link);

  if (!idVideo) {
    return (
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className="flex flex-col items-center justify-center size-full gap-2 text-sm font-semibold text-marca transition-colors hover:bg-marca-clara"
      >
        <IconeVideo className="size-6" />
        Assistir vídeo
      </a>
    );
  }

  if (tocando) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${idVideo}?autoplay=1`}
        title={titulo}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="size-full"
      />
    );
  }

  return (
    <button
      type="button"
      aria-label={`Assistir: ${titulo}`}
      onClick={() => definirTocando(true)}
      className="group relative grid place-items-center size-full cursor-pointer"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://i.ytimg.com/vi/${idVideo}/hqdefault.jpg`}
        alt=""
        loading="lazy"
        className="absolute inset-0 size-full object-cover"
      />
      <span className="relative grid place-items-center size-14 text-white bg-black/70 rounded-full transition-colors group-hover:bg-marca">
        <IconeVideo className="size-6 translate-x-0.5" />
      </span>
    </button>
  );
}
