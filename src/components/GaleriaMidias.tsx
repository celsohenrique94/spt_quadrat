import { IconeFoto, IconeSimbolo, IconeVideo } from "@/components/Icones";

type TipoMidia = "foto" | "video" | "simbolo";

interface Midia {
  tipo: TipoMidia;
  rotulo: string;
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
          <div
            key={midia.rotulo}
            className="flex flex-col items-center justify-center aspect-16/10 gap-2 text-[13px] font-medium text-suave bg-sutil border border-dashed border-linha-forte rounded-lg"
          >
            <Icone className="size-5.5" />
            {midia.rotulo}
          </div>
        );
      })}
    </div>
  );
}
