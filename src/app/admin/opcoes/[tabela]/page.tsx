import { notFound } from "next/navigation";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { MenuRegistrarEditar } from "@/components/MenuRegistrarEditar";
import { buscarTabelaOpcao, gerarParametrosTabelasOpcoes } from "@/lib/tabelasOpcoes";

export const generateStaticParams = gerarParametrosTabelasOpcoes;

export default async function MenuTabelaOpcaoPage({ params }: PageProps<"/admin/opcoes/[tabela]">) {
  const { tabela: chaveTabela } = await params;
  const tabela = buscarTabelaOpcao(chaveTabela);
  if (!tabela) notFound();

  return (
    <div className="flex flex-col gap-10">
      <CabecalhoPagina secao="Painel Admin" titulo={tabela.titulo} descricao={tabela.descricao} />
      <MenuRegistrarEditar caminhoBase={`/admin/opcoes/${chaveTabela}`} titulo={tabela.titulo} />
    </div>
  );
}
