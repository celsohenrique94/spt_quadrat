import { connection } from "next/server";
import { Suspense } from "react";
import { salvarElemento } from "@/app/admin/elementos/acoes";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioElemento } from "@/components/FormularioElemento";
import { listarElementos, listarOpcoesElemento } from "@/lib/elementosCampo";

// Lê o banco na hora do pedido, para a busca mostrar sempre os elementos atuais.
async function FormularioEdicao() {
  await connection();
  const [opcoes, elementosCadastrados] = await Promise.all([listarOpcoesElemento(), listarElementos()]);
  return (
    <FormularioElemento
      acao={salvarElemento.bind(null, "editar")}
      modo="editar"
      opcoes={opcoes}
      elementosCadastrados={elementosCadastrados}
    />
  );
}

export default function EditarElementoPage() {
  return (
    <div className="flex flex-col gap-6">
      <BotaoVoltar caminho="/admin/elementos" />
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Elementos"
        descricao="Busque um elemento cadastrado para editar."
      />
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <FormularioEdicao />
      </Suspense>
    </div>
  );
}
