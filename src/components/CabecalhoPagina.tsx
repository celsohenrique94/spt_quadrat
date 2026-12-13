import { IconeSetaDireita } from "@/components/Icones";

interface PropriedadesCabecalhoPagina {
  secao?: string;
  titulo: string;
  descricao: string;
}

export function CabecalhoPagina({
  secao,
  titulo,
  descricao,
}: PropriedadesCabecalhoPagina) {
  return (
    <header className="flex flex-col max-w-[72ch] gap-2">
      {secao && (
        <p className="flex flex-wrap items-center gap-1.5 text-[13px] text-suave">
          {secao}
          <IconeSetaDireita className="size-3.5" />
          {titulo}
        </p>
      )}
      <h1 className="text-[26px]/tight font-bold tracking-tight text-tinta sm:text-3xl/tight">
        {titulo}
      </h1>
      <p className="text-[17px] text-suave">{descricao}</p>
    </header>
  );
}
