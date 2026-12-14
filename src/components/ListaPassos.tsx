import { GaleriaMidias } from "@/components/GaleriaMidias";

// Mesmo formato de cada item da coluna "passos" (JSONB) no banco.
export interface Passo {
  descricao: string;
  linkFoto: string | null;
  linkVideo: string | null;
}

export function ListaPassos({ passos }: { passos: Passo[] }) {
  return (
    <ol className="flex flex-col">
      {passos.map((passo, indice) => {
        const numeroPasso = indice + 1;
        const midiasPasso = [
          ...(passo.linkFoto
            ? [{ tipo: "foto" as const, rotulo: `Foto do passo ${numeroPasso}`, link: passo.linkFoto }]
            : []),
          ...(passo.linkVideo
            ? [{ tipo: "video" as const, rotulo: `Vídeo do passo ${numeroPasso}`, link: passo.linkVideo }]
            : []),
        ];

        return (
          <li key={indice} className="relative flex flex-col max-w-[70ch] pt-0.5 pb-5 pl-11 gap-3 last:pb-0">
            <span
              aria-hidden="true"
              className="absolute top-0 left-0 grid place-items-center size-7 text-[13px] font-semibold text-marca bg-superficie border-[1.5px] border-marca rounded-full"
            >
              {numeroPasso}
            </span>
            {indice < passos.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute top-8 bottom-1 left-[13.5px] w-px bg-linha-forte"
              />
            )}
            <span>{passo.descricao}</span>
            {midiasPasso.length > 0 && (
              <div className="max-w-xs">
                <GaleriaMidias midias={midiasPasso} />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
