import type { Metadata } from "next";
import Link from "next/link";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";

export const metadata: Metadata = {
  title: "Página não encontrada — SPT",
};

export default function PaginaNaoEncontrada() {
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo="Página não encontrada"
        descricao="O endereço pode ter mudado ou estar digitado errado. Use o menu ou volte para o início."
      />
      <Link
        href="/"
        className="inline-flex items-center justify-center self-start min-h-10 px-4 py-2 text-sm font-semibold text-sobre-marca bg-marca border border-marca rounded-md transition-colors hover:bg-marca-forte"
      >
        Ir para o início
      </Link>
    </div>
  );
}
