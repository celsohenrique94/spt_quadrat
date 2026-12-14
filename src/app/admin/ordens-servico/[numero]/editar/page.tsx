import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { buscarClientePorCpfCnpj, salvarOrdemServico } from "@/app/admin/ordens-servico/acoes";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { EstadoVazio } from "@/components/EstadoVazio";
import { FormularioOrdemServico } from "@/components/FormularioOrdemServico";
import { MENSAGENS_FALHA } from "@/lib/estadoFormulario";
import { buscarOrdemParaEdicao, lerNumeroOrdem, listarOpcoesOrdemServico } from "@/lib/leiturasOrdensServico";
import { situacaoPermiteEdicao } from "@/lib/ordensServico";

// O número da OS só é conhecido no pedido, e a barra lateral (no layout) lê o endereço da página: sem isso o build
// recusa a rota. A navegação para cá espera o servidor responder, em vez de mostrar antes uma tela de carregamento.
export const instant = false;

// O número vem do endereço e a OS muda: tudo é lido na hora do pedido.
async function EdicaoOrdem({ parametros }: { parametros: PageProps<"/admin/ordens-servico/[numero]/editar">["params"] }) {
  const numero = lerNumeroOrdem((await parametros).numero);
  const [ordem, opcoes] = numero
    ? await Promise.all([buscarOrdemParaEdicao(numero), listarOpcoesOrdemServico()])
    : [null, null];
  if (!numero || !ordem || !opcoes) notFound();

  return (
    <>
      <BotaoVoltar caminho={`/admin/ordens-servico/${numero}`} />
      <CabecalhoPagina
        secao="Painel Admin"
        titulo={`Editar OS nº ${numero}`}
        descricao="Só a OS em andamento pode ser editada. Mudar os dados do cliente atualiza o cadastro dele."
      />
      {situacaoPermiteEdicao(ordem.situacao) ? (
        <FormularioOrdemServico
          acao={salvarOrdemServico.bind(null, "editar")}
          modo="editar"
          opcoes={opcoes}
          buscarCliente={buscarClientePorCpfCnpj}
          valoresSalvos={ordem.valores}
        />
      ) : (
        <EstadoVazio mensagem={MENSAGENS_FALHA.ordemFinalizada}>
          <Link href={`/admin/ordens-servico/${numero}`} className="font-semibold text-marca hover:underline">
            Ver a OS nº {numero}
          </Link>
        </EstadoVazio>
      )}
    </>
  );
}

export default function EditarOrdemServicoPage({ params }: PageProps<"/admin/ordens-servico/[numero]/editar">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <EdicaoOrdem parametros={params} />
      </Suspense>
    </div>
  );
}
