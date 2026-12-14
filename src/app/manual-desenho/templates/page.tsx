import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaTemplates } from "@/components/ConsultaTemplates";
import { EstadoVazio } from "@/components/EstadoVazio";
import { listarTemplatesConsulta } from "@/lib/consulta";

export default async function TemplatesPage() {
  const templates = await listarTemplatesConsulta();

  return (
    <>
      <CabecalhoPagina
        secao="Manual de Desenho"
        titulo="Templates e Materiais"
        descricao="Arquivos .DWT e materiais de apoio organizados por contrato e atividade."
      />

      {templates.length === 0 ? (
        <EstadoVazio mensagem="Nenhum material cadastrado ainda." />
      ) : (
        <ConsultaTemplates templates={templates} />
      )}
    </>
  );
}
