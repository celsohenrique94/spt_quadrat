import { connection } from "next/server";
import { Suspense } from "react";
import { salvarProcedimento } from "@/app/admin/procedimentos/acoes";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioProcedimento } from "@/components/FormularioProcedimento";
import { listarOpcoesProcedimento, listarProcedimentos } from "@/lib/procedimentosEquipamento";

// Lê o banco na hora do pedido, para os selects mostrarem sempre os procedimentos atuais.
async function FormularioEdicao() {
  await connection();
  const [opcoes, procedimentosCadastrados] = await Promise.all([listarOpcoesProcedimento(), listarProcedimentos()]);
  return (
    <FormularioProcedimento
      acao={salvarProcedimento.bind(null, "editar")}
      modo="editar"
      opcoes={opcoes}
      procedimentosCadastrados={procedimentosCadastrados}
    />
  );
}

export default function EditarProcedimentoPage() {
  return (
    <div className="flex flex-col gap-6">
      <BotaoVoltar caminho="/admin/procedimentos" />
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Procedimentos"
        descricao="Escolha um procedimento cadastrado para editar."
      />
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <FormularioEdicao />
      </Suspense>
    </div>
  );
}
