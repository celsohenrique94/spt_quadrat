import { connection } from "next/server";
import { Suspense } from "react";
import { salvarTemplate } from "@/app/admin/templates/acoes";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioTemplate } from "@/components/FormularioTemplate";
import { listarOpcoesTemplate } from "@/lib/templatesMateriais";

// Lê o banco na hora do pedido: contratos, atividades e tipos de arquivo mudam conforme o admin cadastra.
async function FormularioRegistro() {
  await connection();
  const opcoes = await listarOpcoesTemplate();
  return <FormularioTemplate acao={salvarTemplate.bind(null, "registrar")} modo="registrar" opcoes={opcoes} />;
}

export default function RegistrarTemplatePage() {
  return (
    <div className="flex flex-col gap-6">
      <BotaoVoltar caminho="/admin/templates" />
      <CabecalhoPagina secao="Painel Admin" titulo="Cadastro de Templates" descricao="Registre um novo template." />
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <FormularioRegistro />
      </Suspense>
    </div>
  );
}
