import { connection } from "next/server";
import { Suspense } from "react";
import { buscarClientePorCpfCnpj, salvarOrdemServico } from "@/app/admin/ordens-servico/acoes";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioOrdemServico } from "@/components/FormularioOrdemServico";
import { listarOpcoesOrdemServico } from "@/lib/leiturasOrdensServico";

// Lê o banco na hora do pedido: tipos de serviço e equipamentos mudam conforme o admin cadastra.
async function FormularioRegistro() {
  await connection();
  const opcoes = await listarOpcoesOrdemServico();
  return (
    <FormularioOrdemServico
      acao={salvarOrdemServico.bind(null, "registrar")}
      modo="registrar"
      opcoes={opcoes}
      buscarCliente={buscarClientePorCpfCnpj}
    />
  );
}

export default function RegistrarOrdemServicoPage() {
  return (
    <div className="flex flex-col gap-6">
      <BotaoVoltar caminho="/admin/ordens-servico" />
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Nova OS"
        descricao="Registre uma ordem de serviço. Ao salvar, a OS recebe um número e abre para imprimir."
      />
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <FormularioRegistro />
      </Suspense>
    </div>
  );
}
