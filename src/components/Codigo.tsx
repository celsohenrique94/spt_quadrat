import type { ReactNode } from "react";

interface PropriedadesCodigo {
  // Nas listas, todos os códigos ocupam a mesma largura, para os nomes ficarem alinhados. Um código comprido
  // quebra em duas linhas. A cor vem da linha, porque muda quando ela está selecionada.
  emColuna?: boolean;
  children: ReactNode;
}

export function Codigo({ emColuna, children }: PropriedadesCodigo) {
  return (
    <span
      className={`text-[13px]/snug font-bold tracking-wide tabular-nums wrap-anywhere ${emColuna ? "shrink-0 w-21" : "text-marca"}`}
    >
      {children}
    </span>
  );
}
