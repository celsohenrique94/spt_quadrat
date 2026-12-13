import type { ReactNode } from "react";
import { IconeInformacao } from "@/components/Icones";

export function Observacao({ children }: { children: ReactNode }) {
  return (
    <div
      role="note"
      className="flex items-start px-4 py-3.5 gap-3 text-[15px] text-tinta bg-marca-clara border border-marca-borda rounded-lg"
    >
      <IconeInformacao className="size-4.5 mt-0.5 text-marca" />
      <div>
        <strong className="block mb-0.5 text-sm">Observação</strong>
        {children}
      </div>
    </div>
  );
}
