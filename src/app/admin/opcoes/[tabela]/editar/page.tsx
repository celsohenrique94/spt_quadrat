import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { salvarOpcao } from "@/app/admin/opcoes/acoes";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioOpcao } from "@/components/FormularioOpcao";
import { buscarTabelaOpcao, gerarParametrosTabelasOpcoes, type TabelaOpcao } from "@/lib/tabelasOpcoes";

export const generateStaticParams = gerarParametrosTabelasOpcoes;

// Lê o banco na hora do pedido, para o select mostrar sempre as opções atuais.
async function FormularioEdicao({ chaveTabela, tabela }: { chaveTabela: string; tabela: TabelaOpcao }) {
  await connection();
  const [opcoesCadastradas, opcoesPai] = await Promise.all([tabela.listar(), tabela.pai?.listar()]);
  return (
    <FormularioOpcao
      acao={salvarOpcao.bind(null, chaveTabela, "editar")}
      modo="editar"
      exemplo={tabela.exemplo}
      pai={
        tabela.pai &&
        opcoesPai && { campo: tabela.pai.campo, rotulo: tabela.pai.rotulo, tabela: tabela.pai.tabela, opcoes: opcoesPai }
      }
      opcoesCadastradas={opcoesCadastradas}
    />
  );
}

// O endereço (a tabela) só é lido dentro do <Suspense>: assim a casca da página é a mesma para todas as tabelas
// e a navegação até ela não espera o servidor. Tabela inexistente ainda mostra a página "não encontrada", mas,
// como a resposta já começou, com o código 200 em vez de 404.
async function ConteudoEdicao({ params }: { params: PageProps<"/admin/opcoes/[tabela]/editar">["params"] }) {
  const { tabela: chaveTabela } = await params;
  const tabela = buscarTabelaOpcao(chaveTabela);
  if (!tabela) notFound();

  return (
    <>
      <BotaoVoltar caminho={`/admin/opcoes/${chaveTabela}`} />
      <CabecalhoPagina
        secao="Painel Admin"
        titulo={tabela.titulo}
        descricao="Escolha uma opção cadastrada para editar."
      />
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <FormularioEdicao chaveTabela={chaveTabela} tabela={tabela} />
      </Suspense>
    </>
  );
}

export default function EditarOpcaoPage({ params }: PageProps<"/admin/opcoes/[tabela]/editar">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <ConteudoEdicao params={params} />
      </Suspense>
    </div>
  );
}
