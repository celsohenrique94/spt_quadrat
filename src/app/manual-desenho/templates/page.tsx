import type { Metadata } from "next";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaTemplates } from "@/components/ConsultaTemplates";
import { EstadoVazio } from "@/components/EstadoVazio";
import { listarTemplatesConsulta } from "@/lib/consulta";

const TITULO = "Templates e Materiais";
const DESCRICAO = "Arquivos .DWT e materiais de apoio organizados por contrato e atividade.";

export const metadata: Metadata = { title: TITULO, description: DESCRICAO };

export default async function TemplatesPage() {
  const templates = await listarTemplatesConsulta();

  return (
    <>
      <CabecalhoPagina
        secao="Manual de Desenho"
        titulo={TITULO}
        descricao={DESCRICAO}
      />

      {templates.length === 0 ? (
        <EstadoVazio mensagem="Nenhum material cadastrado ainda." />
      ) : (
        <ConsultaTemplates templates={templates} />
      )}
    </>
  );
}
