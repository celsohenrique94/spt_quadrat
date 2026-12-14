import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ListaOrdensServico } from "@/components/ListaOrdensServico";
import { listarOrdensServico } from "@/lib/leiturasOrdensServico";

// Lê o banco na hora do pedido, para a lista mostrar sempre as OS atuais.
async function Lista() {
  await connection();
  return <ListaOrdensServico ordens={await listarOrdensServico()} />;
}

export default function OrdensServicoPage() {
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Ordens de Serviço"
        descricao="Registre, acompanhe e imprima as ordens de serviço."
      />
      <Link
        href="/admin/ordens-servico/registrar"
        className="inline-flex items-center justify-center self-start min-h-10 px-4 py-2 text-sm font-semibold text-sobre-marca bg-marca border border-marca rounded-md transition-colors hover:bg-marca-forte"
      >
        Nova OS
      </Link>
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <Lista />
      </Suspense>
    </div>
  );
}
