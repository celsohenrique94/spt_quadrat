import { connection } from "next/server";
import { Suspense } from "react";
import { salvarProcedimento } from "@/app/admin/procedimentos/acoes";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioProcedimento } from "@/components/FormularioProcedimento";
import { listarOpcoesProcedimento } from "@/lib/procedimentosEquipamento";

// Lê o banco na hora do pedido: categorias e equipamentos mudam conforme o admin cadastra.
async function FormularioRegistro() {
  await connection();
  const opcoes = await listarOpcoesProcedimento();
  return (
    <FormularioProcedimento acao={salvarProcedimento.bind(null, "registrar")} modo="registrar" opcoes={opcoes} />
  );
}

export default function RegistrarProcedimentoPage() {
  return (
    <div className="flex flex-col gap-6">
      <BotaoVoltar caminho="/admin/procedimentos" />
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Procedimentos"
        descricao="Registre um novo procedimento."
      />
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <FormularioRegistro />
      </Suspense>
    </div>
  );
}
