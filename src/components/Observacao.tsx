import type { ReactNode } from "react";

export function Observacao({ children }: { children: ReactNode }) {
  return (
    <div role="note" className="max-w-[70ch] pt-4 text-[15px] text-tinta border-t border-marca">
      <strong className="block mb-0.5 text-sm text-marca">Observação</strong>
      {children}
    </div>
  );
}
