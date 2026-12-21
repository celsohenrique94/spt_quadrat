import Link from "next/link";
import { IconeSetaDireita } from "@/components/Icones";

interface Modulo {
  nome: string;
  resumo: string;
  caminho: string;
}

export function ListaModulos({ modulos }: { modulos: Modulo[] }) {
  return (
    <ul className="-mx-3">
      {modulos.map((modulo) => (
        <li key={modulo.caminho}>
          <Link
            href={modulo.caminho}
            className="group flex items-center px-3 py-3 gap-3 rounded-md transition-colors hover:bg-faixa"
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
