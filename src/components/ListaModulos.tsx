import Link from "next/link";
import { IconeSetaDireita } from "@/components/Icones";

interface Modulo {
  nome: string;
  resumo: string;
  caminho: string;
}

export function ListaModulos({ modulos }: { modulos: Modulo[] }) {
  return (
    <ul className="overflow-hidden border border-linha rounded-lg divide-y divide-linha">
      {modulos.map((modulo) => (
        <li key={modulo.caminho}>
          <Link
            href={modulo.caminho}
            className="group flex items-center px-4 py-3.5 gap-3 transition-colors hover:bg-sutil"
          >
            <span className="flex flex-col flex-1 min-w-0">
              <span className="text-[15px] font-semibold text-tinta group-hover:text-marca">
                {modulo.nome}
              </span>
              <span className="text-sm text-suave">{modulo.resumo}</span>
            </span>
            <IconeSetaDireita className="size-4 text-suave" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
