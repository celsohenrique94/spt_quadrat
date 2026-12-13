import { connection } from "next/server";
import { Suspense } from "react";
import { salvarTutorial } from "@/app/admin/tutoriais/acoes";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioTutorial } from "@/components/FormularioTutorial";
import { listarOpcoesTutorial, listarTutoriais } from "@/lib/tutoriais";

// Lê o banco na hora do pedido, para a busca mostrar sempre os tutoriais atuais.
async function FormularioEdicao() {
  await connection();
  const [opcoes, tutoriaisCadastrados] = await Promise.all([listarOpcoesTutorial(), listarTutoriais()]);
  return (
    <FormularioTutorial
      acao={salvarTutorial.bind(null, "editar")}
      modo="editar"
      opcoes={opcoes}
      tutoriaisCadastrados={tutoriaisCadastrados}
    />
  );
}

export default function EditarTutorialPage() {
  return (
    <div className="flex flex-col gap-6">
      <BotaoVoltar caminho="/admin/tutoriais" />
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Tutoriais"
        descricao="Busque um tutorial cadastrado para editar."
      />
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <FormularioEdicao />
      </Suspense>
    </div>
  );
}
