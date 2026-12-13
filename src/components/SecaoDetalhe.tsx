import type { ReactNode } from "react";

interface PropriedadesSecaoDetalhe {
  titulo: string;
  children: ReactNode;
}

export function SecaoDetalhe({ titulo, children }: PropriedadesSecaoDetalhe) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-base font-semibold text-tinta">{titulo}</h3>
      {children}
    </section>
  );
}
