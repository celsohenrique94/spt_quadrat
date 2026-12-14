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

export function GaleriaMidias({ midias }: { midias: Midia[] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-3">
      {midias.map((midia) => {
        const Icone = ICONES_MIDIA[midia.tipo];

        return (
          <figure key={midia.rotulo} className="flex flex-col gap-1.5">
            <div className="overflow-hidden aspect-16/10 bg-sutil border border-linha rounded-lg">
              {midia.tipo === "video" ? (
                <VideoYoutube link={midia.link} titulo={midia.rotulo} />
              ) : (
                <a href={midia.link} target="_blank" rel="noopener noreferrer" className="block size-full">
                  {/* <img> comum, e não o next/image: o link pode ser de qualquer site, e o next/image só
                      aceita os domínios configurados. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={linkMiniatura(midia.link)} alt={midia.rotulo} loading="lazy" className="size-full object-contain" />
                </a>
              )}
            </div>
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
