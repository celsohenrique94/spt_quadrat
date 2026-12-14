import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { salvarOpcao } from "@/app/admin/opcoes/acoes";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioOpcao } from "@/components/FormularioOpcao";
import { buscarTabelaOpcao, gerarParametrosTabelasOpcoes, type TabelaOpcao } from "@/lib/tabelasOpcoes";

export const generateStaticParams = gerarParametrosTabelasOpcoes;

// Lê o banco na hora do pedido: a lista do pai (ex.: softwares) muda conforme o admin cadastra.
async function FormularioRegistro({ chaveTabela, tabela }: { chaveTabela: string; tabela: TabelaOpcao }) {
  let pai;
  if (tabela.pai) {
    await connection();
    pai = {
      campo: tabela.pai.campo,
      rotulo: tabela.pai.rotulo,
      tabela: tabela.pai.tabela,
      opcoes: await tabela.pai.listar(),
    };
  }
  return (
    <FormularioOpcao
      acao={salvarOpcao.bind(null, chaveTabela, "registrar")}
      modo="registrar"
      exemplo={tabela.exemplo}
      pai={pai}
    />
  );
}

// O endereço (a tabela) só é lido dentro do <Suspense>: assim a casca da página é a mesma para todas as tabelas
// e a navegação até ela não espera o servidor. Tabela inexistente ainda mostra a página "não encontrada", mas,
// como a resposta já começou, com o código 200 em vez de 404.
async function ConteudoRegistro({ params }: { params: PageProps<"/admin/opcoes/[tabela]/registrar">["params"] }) {
  const { tabela: chaveTabela } = await params;
  const tabela = buscarTabelaOpcao(chaveTabela);
  if (!tabela) notFound();

  return (
    <>
      <BotaoVoltar caminho={`/admin/opcoes/${chaveTabela}`} />
      <CabecalhoPagina secao="Painel Admin" titulo={tabela.titulo} descricao="Registre uma nova opção." />
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <FormularioRegistro chaveTabela={chaveTabela} tabela={tabela} />
      </Suspense>
    </>
  );
}

export default function RegistrarOpcaoPage({ params }: PageProps<"/admin/opcoes/[tabela]/registrar">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <ConteudoRegistro params={params} />
      </Suspense>
    </div>
  );
}
