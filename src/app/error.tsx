"use client";

import Link from "next/link";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";

// Aparece quando uma página não consegue ser montada (ex.: banco fora do ar). O topo e o menu continuam na
// tela. O detalhe do erro fica só no log do servidor; a tela mostra apenas o que a pessoa pode fazer.
export default function ErroPagina({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo="Não foi possível carregar esta página"
        descricao="Tente de novo em instantes. Se o problema continuar, avise o responsável pelo site."
      />
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-sobre-marca bg-marca border border-marca rounded-md cursor-pointer transition-colors hover:bg-marca-forte"
        >
          Tentar de novo
        </button>
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-tinta bg-superficie border border-linha-forte rounded-md transition-colors hover:bg-sutil"
        >
          Ir para o início
        </Link>
      </div>
    </div>
  );
}
