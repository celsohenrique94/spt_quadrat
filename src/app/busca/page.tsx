import type { Metadata } from "next";
import { BuscaGeral } from "@/components/BuscaGeral";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { montarIndiceBusca } from "@/lib/buscaGeral";

const DESCRICAO = "Procure em códigos, procedimentos, tutoriais e templates de uma vez só.";

export const metadata: Metadata = { title: "Buscar", description: DESCRICAO };

export default async function BuscaPage() {
  const resultados = await montarIndiceBusca();

  return (
    <>
      <CabecalhoPagina titulo="Buscar" descricao={DESCRICAO} />
      <BuscaGeral resultados={resultados} />
    </>
  );
}
