import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cancelarOrdemServico, concluirOrdemServico } from "@/app/admin/ordens-servico/acoes";
import { AcoesOrdemServico } from "@/components/AcoesOrdemServico";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { DetalheOrdemServico } from "@/components/DetalheOrdemServico";
import { EstadoVazio } from "@/components/EstadoVazio";
import { buscarOrdemServico, lerNumeroOrdem } from "@/lib/leiturasOrdensServico";
import { situacaoPermiteEdicao } from "@/lib/ordensServico";

// O número da OS só é conhecido no pedido, e a barra lateral (no layout) lê o endereço da página: sem isso o build
// recusa a rota. A navegação para cá espera o servidor responder, em vez de mostrar antes uma tela de carregamento.
export const instant = false;

// O número vem do endereço e a OS muda (editar, concluir): tudo é lido na hora do pedido.
async function Ordem({ parametros }: { parametros: PageProps<"/admin/ordens-servico/[numero]">["params"] }) {
  const numero = lerNumeroOrdem((await parametros).numero);
  const ordem = numero && (await buscarOrdemServico(numero));
  if (!numero || !ordem) notFound();

  if (!ordem.detalhe) {
    return (
      <EstadoVazio mensagem="Não foi possível mostrar esta OS: a cópia gravada na finalização está num formato inesperado. Avise o responsável pelo site." />
    );
  }
  return (
    <>
      <AcoesOrdemServico
        numero={numero}
        finalizacao={
          situacaoPermiteEdicao(ordem.situacao)
            ? { concluir: concluirOrdemServico.bind(null, numero), cancelar: cancelarOrdemServico.bind(null, numero) }
            : undefined
        }
      />
      <DetalheOrdemServico ordem={ordem.detalhe} />
    </>
  );
}

export default function OrdemServicoPage({ params }: PageProps<"/admin/ordens-servico/[numero]">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="print:hidden">
        <BotaoVoltar caminho="/admin/ordens-servico" />
      </div>
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <Ordem parametros={params} />
      </Suspense>
    </div>
  );
}
