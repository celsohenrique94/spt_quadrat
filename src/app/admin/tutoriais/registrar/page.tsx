import { connection } from "next/server";
import { Suspense } from "react";
import { salvarTutorial } from "@/app/admin/tutoriais/acoes";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioTutorial } from "@/components/FormularioTutorial";
import { listarOpcoesTutorial } from "@/lib/tutoriais";

// Lê o banco na hora do pedido: softwares e categorias mudam conforme o admin cadastra.
async function FormularioRegistro() {
  await connection();
  const opcoes = await listarOpcoesTutorial();
  return <FormularioTutorial acao={salvarTutorial.bind(null, "registrar")} modo="registrar" opcoes={opcoes} />;
}

export default function RegistrarTutorialPage() {
  return (
    <div className="flex flex-col gap-6">
      <BotaoVoltar caminho="/admin/tutoriais" />
      <CabecalhoPagina secao="Painel Admin" titulo="Cadastro de Tutoriais" descricao="Registre um novo tutorial." />
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <FormularioRegistro />
      </Suspense>
    </div>
  );
}
