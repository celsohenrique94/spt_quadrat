import type { Metadata } from "next";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaEquipamentos } from "@/components/ConsultaEquipamentos";
import { EstadoVazio } from "@/components/EstadoVazio";
import { MarcadorPedido } from "@/components/MarcadorPedido";
import { listarEquipamentosConsulta } from "@/lib/consulta";

const TITULO = "Equipamentos e Procedimentos";
const DESCRICAO = "Configuração e operação de cada equipamento, organizadas por tipo de aparelho.";

// Link com um equipamento (?equipamento=...) e um procedimento dele (&item=...): a prévia e a aba mostram o
// procedimento; só com o equipamento, o nome dele.
export async function generateMetadata({ searchParams }: PageProps<"/manual-campo/equipamentos">): Promise<Metadata> {
  const { equipamento: slugEquipamento, item } = await searchParams;
  const equipamento = (await listarEquipamentosConsulta())
    .flatMap((categoria) => categoria.equipamentos)
    .find(({ slug }) => slug === slugEquipamento);
  if (!equipamento) return { title: TITULO, description: DESCRICAO };
  const procedimento = equipamento.procedimentos.find(({ slug }) => slug === item);
  if (!procedimento) return { title: equipamento.nome, description: DESCRICAO };
  return { title: `${procedimento.titulo} (${equipamento.nome})`, description: procedimento.descricao };
}

export default async function EquipamentosCampoPage() {
  const categorias = await listarEquipamentosConsulta();

  return (
    <>
      <CabecalhoPagina
        secao="Manual de Campo"
        titulo={TITULO}
        descricao={DESCRICAO}
      />
      <MarcadorPedido />

      {categorias.length === 0 ? (
        <EstadoVazio mensagem="Nenhum procedimento cadastrado ainda." />
      ) : (
        <ConsultaEquipamentos categorias={categorias} />
      )}
    </>
  );
}
