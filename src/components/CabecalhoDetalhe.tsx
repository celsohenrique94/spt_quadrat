import type { ReactNode } from "react";

interface Metadado {
  rotulo: string;
  valor: ReactNode;
}

interface PropriedadesCabecalhoDetalhe {
  etiqueta?: ReactNode;
  titulo: string;
  resumo?: string;
  metadados?: Metadado[];
}

export function CabecalhoDetalhe({
  etiqueta,
  titulo,
  resumo,
  metadados,
}: PropriedadesCabecalhoDetalhe) {
  return (
    <div className="flex flex-col items-start pb-5 gap-2.5 border-b border-linha">
      {etiqueta}
      <h2 className="text-[22px]/snug font-bold tracking-tight text-tinta">
        {titulo}
      </h2>
      {resumo && <p className="text-[15px] text-suave">{resumo}</p>}
      {metadados && (
        <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {metadados.map((metadado) => (
            <div key={metadado.rotulo} className="flex items-center gap-1.5">
              <dt className="text-suave">{metadado.rotulo}</dt>
              <dd className="font-medium text-tinta">{metadado.valor}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
