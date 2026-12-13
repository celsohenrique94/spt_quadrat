import Link from "next/link";
import { notFound } from "next/navigation";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { buscarTabelaOpcao, gerarParametrosTabelasOpcoes } from "@/lib/tabelasOpcoes";

export const generateStaticParams = gerarParametrosTabelasOpcoes;

const CLASSES_BOTAO_MENU =
  "flex items-center justify-center w-full min-h-12 px-4 py-3 text-base font-semibold text-tinta bg-superficie border border-linha-forte rounded-lg transition-colors hover:text-marca hover:bg-marca-clara hover:border-marca-borda";

export default async function MenuTabelaOpcaoPage({ params }: PageProps<"/admin/opcoes/[tabela]">) {
  const { tabela: chaveTabela } = await params;
  const tabela = buscarTabelaOpcao(chaveTabela);
  if (!tabela) notFound();

  return (
    <div className="flex flex-col gap-10">
      <CabecalhoPagina secao="Painel Admin" titulo={tabela.titulo} descricao={tabela.descricao} />
      <nav aria-label={`Ações de ${tabela.titulo}`} className="flex flex-col w-full max-w-xs mx-auto gap-3">
        <Link href={`/admin/opcoes/${chaveTabela}/registrar`} className={CLASSES_BOTAO_MENU}>
          Registrar
        </Link>
        <Link href={`/admin/opcoes/${chaveTabela}/editar`} className={CLASSES_BOTAO_MENU}>
          Editar
        </Link>
      </nav>
    </div>
  );
}
