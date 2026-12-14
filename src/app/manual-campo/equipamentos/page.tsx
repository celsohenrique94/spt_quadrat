import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaEquipamentos } from "@/components/ConsultaEquipamentos";
import { EstadoVazio } from "@/components/EstadoVazio";
import { listarEquipamentosConsulta } from "@/lib/consulta";

export default async function EquipamentosCampoPage() {
  const categorias = await listarEquipamentosConsulta();

  return (
    <>
      <CabecalhoPagina
        secao="Manual de Campo"
        titulo="Equipamentos e Procedimentos"
        descricao="Configuração e operação de cada equipamento, organizadas por tipo de aparelho."
      />

      {categorias.length === 0 ? (
        <EstadoVazio mensagem="Nenhum procedimento cadastrado ainda." />
      ) : (
        <ConsultaEquipamentos categorias={categorias} />
      )}
    </>
  );
}
