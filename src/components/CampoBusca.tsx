import { IconeBusca } from "@/components/Icones";

interface PropriedadesCampoBusca {
  id: string;
  rotulo: string;
  exemplo: string;
  valor: string;
  aoAlterar: (valor: string) => void;
  focoAutomatico?: boolean;
}

export function CampoBusca({
  id,
  rotulo,
  exemplo,
  valor,
  aoAlterar,
  focoAutomatico,
}: PropriedadesCampoBusca) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-tinta">
        {rotulo}
      </label>
      <div className="relative">
        <IconeBusca className="absolute top-1/2 left-3 size-4.5 text-suave -translate-y-1/2 pointer-events-none" />
        <input
          id={id}
          type="search"
          value={valor}
          onChange={(evento) => aoAlterar(evento.target.value)}
          placeholder={exemplo}
          autoComplete="off"
          autoFocus={focoAutomatico}
          className="w-full h-11 pr-3 pl-10 text-base text-tinta bg-superficie border border-linha-forte rounded-md placeholder:text-exemplo focus:border-marca focus:outline-2 focus:-outline-offset-1 focus:outline-marca"
        />
      </div>
    </div>
  );
}
