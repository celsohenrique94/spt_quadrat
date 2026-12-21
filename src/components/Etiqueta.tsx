import type { ReactNode } from "react";

export function Etiqueta({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 text-[13px] font-semibold tracking-wide tabular-nums whitespace-nowrap text-tinta bg-faixa-forte border border-transparent rounded-sm print:border-linha">
      {children}
    </span>
  );
}
