import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { MenuRegistrarEditar } from "@/components/MenuRegistrarEditar";
import { buscarTabelaOpcao, gerarParametrosTabelasOpcoes } from "@/lib/tabelasOpcoes";

export const generateStaticParams = gerarParametrosTabelasOpcoes;

// O endereço (a tabela) só é lido dentro do <Suspense>: assim a casca da página é a mesma para todas as tabelas
// e a navegação até ela não espera o servidor. Tabela inexistente ainda mostra a página "não encontrada", mas,
// como a resposta já começou, com o código 200 em vez de 404.
async function MenuTabela({ params }: { params: PageProps<"/admin/opcoes/[tabela]">["params"] }) {
  const { tabela: chaveTabela } = await params;
  const tabela = buscarTabelaOpcao(chaveTabela);
  if (!tabela) notFound();

  return (
    <>
      <CabecalhoPagina secao="Painel Admin" titulo={tabela.titulo} descricao={tabela.descricao} />
      <MenuRegistrarEditar caminhoBase={`/admin/opcoes/${chaveTabela}`} titulo={tabela.titulo} />
    </>
  );
}

export default function MenuTabelaOpcaoPage({ params }: PageProps<"/admin/opcoes/[tabela]">) {
  return (
    <div className="flex flex-col gap-10">
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <MenuTabela params={params} />
      </Suspense>
    </div>
  );
}
