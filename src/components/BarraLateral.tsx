"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { caminhoDoAdmin } from "@/lib/login";

export interface ItemBarraLateral {
  rotulo: string;
  caminho: string;
  correspondenciaExata?: boolean;
}

export interface GrupoBarraLateral {
  titulo?: string;
  icone?: ReactNode;
  itens: ItemBarraLateral[];
}

interface PropriedadesBarraLateral {
  gruposSite: GrupoBarraLateral[];
  gruposAdmin: GrupoBarraLateral[];
  aberta: boolean;
  aoSelecionar: () => void;
}

interface PropriedadesGrupos {
  grupos: GrupoBarraLateral[];
  // null enquanto o endereço não chega: nenhum item fica marcado.
  rotaAtual: string | null;
  aoSelecionar: () => void;
}

export const ID_BARRA_LATERAL = "barra-lateral";

export function BarraLateral({ gruposSite, gruposAdmin, aberta, aoSelecionar }: PropriedadesBarraLateral) {
  // Abaixo de lg vira gaveta; "invisible" tira os links da ordem de tabulação quando fechada.
  return (
    <nav
      id={ID_BARRA_LATERAL}
      aria-label="Navegação principal"
      className={`fixed top-15 bottom-0 left-0 z-35 flex flex-col w-[min(300px,86vw)] px-3 py-5 gap-6 overflow-y-auto bg-fundo border-r border-linha transition-[translate,visibility] duration-200 motion-reduce:transition-none lg:sticky lg:bottom-auto lg:z-auto lg:self-start lg:w-auto lg:h-[calc(100dvh-60px)] lg:visible lg:translate-x-0 print:hidden ${
        aberta ? "visible translate-x-0" : "invisible -translate-x-full"
      }`}
    >
      {/* Em páginas com endereço variável (/softwares/qgis), o endereço só chega no navegador. Até lá
          a barra mostra os grupos do site sem item marcado, em vez de travar o pré-carregamento da página. */}
      <Suspense fallback={<GruposBarraLateral grupos={gruposSite} rotaAtual={null} aoSelecionar={aoSelecionar} />}>
        <GruposDaRota gruposSite={gruposSite} gruposAdmin={gruposAdmin} aoSelecionar={aoSelecionar} />
      </Suspense>
    </nav>
  );
}

function GruposDaRota({ gruposSite, gruposAdmin, aoSelecionar }: Omit<PropriedadesBarraLateral, "aberta">) {
  const rotaAtual = usePathname();

  return (
    <GruposBarraLateral
      grupos={caminhoDoAdmin(rotaAtual) ? gruposAdmin : gruposSite}
      rotaAtual={rotaAtual}
      aoSelecionar={aoSelecionar}
    />
  );
}

function GruposBarraLateral({ grupos, rotaAtual, aoSelecionar }: PropriedadesGrupos) {
  const verificarItemAtivo = (item: ItemBarraLateral) => {
    if (rotaAtual === null) {
      return false;
    }

    if (item.correspondenciaExata) {
      return rotaAtual === item.caminho;
    }

    return rotaAtual === item.caminho || rotaAtual.startsWith(`${item.caminho}/`);
  };

  return grupos.map((grupo) => (
    <div key={grupo.itens[0].caminho} className="flex flex-col gap-0.5">
      {grupo.titulo && (
        <span className="flex items-center px-3 pb-1.5 gap-2 text-[13px] font-semibold text-tinta">
          <span className="text-marca">{grupo.icone}</span>
          {grupo.titulo}
        </span>
      )}

      <ul className="flex flex-col gap-0.5">
        {grupo.itens.map((item) => {
          const itemAtivo = verificarItemAtivo(item);

          return (
            <li key={item.caminho}>
              <Link
                href={item.caminho}
                aria-current={itemAtivo ? "page" : undefined}
                onClick={aoSelecionar}
                className={`flex items-center min-h-10 py-2 pr-3 ${grupo.titulo ? "pl-9" : "pl-3"} text-[15px] rounded-md transition-colors ${
                  itemAtivo
                    ? "font-semibold text-marca bg-marca-clara shadow-[inset_2px_0_0_var(--color-marca)]"
                    : "text-texto hover:text-tinta hover:bg-sutil"
                }`}
              >
                {item.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  ));
}
