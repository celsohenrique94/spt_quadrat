import type { ReactNode } from "react";

interface PropriedadesEstadoVazio {
  mensagem: string;
  children?: ReactNode;
}

export function EstadoVazio({ mensagem, children }: PropriedadesEstadoVazio) {
  return (
    <div className="flex flex-col items-center px-4 py-8 gap-3 text-center text-suave border border-dashed border-linha-forte rounded-lg">
      <p>{mensagem}</p>
      {children}
    </div>
  );
}
