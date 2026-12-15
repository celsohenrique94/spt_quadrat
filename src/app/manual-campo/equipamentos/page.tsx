import type { Metadata } from "next";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaEquipamentos } from "@/components/ConsultaEquipamentos";
import { EstadoVazio } from "@/components/EstadoVazio";
import { listarEquipamentosConsulta } from "@/lib/consulta";

const TITULO = "Equipamentos e Procedimentos";
const DESCRICAO = "Configuração e operação de cada equipamento, organizadas por tipo de aparelho.";

export const metadata: Metadata = { title: TITULO, description: DESCRICAO };

export default async function EquipamentosCampoPage() {
  const categorias = await listarEquipamentosConsulta();

  return (
    <>
      <CabecalhoPagina
        secao="Manual de Campo"
        titulo={TITULO}
        descricao={DESCRICAO}
      />

      {categorias.length === 0 ? (
        <EstadoVazio mensagem="Nenhum procedimento cadastrado ainda." />
      ) : (
        <ConsultaEquipamentos categorias={categorias} />
      )}
    </>
  );
}
