import { connection } from "next/server";
import { Suspense } from "react";
import { salvarElemento } from "@/app/admin/elementos/acoes";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioElemento } from "@/components/FormularioElemento";
import { listarOpcoesElemento } from "@/lib/elementosCampo";

// Lê o banco na hora do pedido: tipos e categorias mudam conforme o admin cadastra.
async function FormularioRegistro() {
  await connection();
  const opcoes = await listarOpcoesElemento();
  return <FormularioElemento acao={salvarElemento.bind(null, "registrar")} modo="registrar" opcoes={opcoes} />;
}

export default function RegistrarElementoPage() {
  return (
    <div className="flex flex-col gap-6">
      <BotaoVoltar caminho="/admin/elementos" />
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Elementos"
        descricao="Registre um novo elemento e a representação dele no desenho."
      />
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <FormularioRegistro />
      </Suspense>
    </div>
  );
}
