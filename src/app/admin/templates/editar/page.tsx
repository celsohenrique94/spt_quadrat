import { connection } from "next/server";
import { Suspense } from "react";
import { salvarTemplate } from "@/app/admin/templates/acoes";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioTemplate } from "@/components/FormularioTemplate";
import { listarOpcoesTemplate, listarTemplates } from "@/lib/templatesMateriais";

// Lê o banco na hora do pedido, para o select mostrar sempre os templates atuais.
async function FormularioEdicao() {
  await connection();
  const [opcoes, templatesCadastrados] = await Promise.all([listarOpcoesTemplate(), listarTemplates()]);
  return (
    <FormularioTemplate
      acao={salvarTemplate.bind(null, "editar")}
      modo="editar"
      opcoes={opcoes}
      templatesCadastrados={templatesCadastrados}
    />
  );
}

export default function EditarTemplatePage() {
  return (
    <div className="flex flex-col gap-6">
      <BotaoVoltar caminho="/admin/templates" />
      <CabecalhoPagina
        secao="Painel Admin"
        titulo="Cadastro de Templates"
        descricao="Escolha um template cadastrado para editar."
      />
      <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
        <FormularioEdicao />
      </Suspense>
    </div>
  );
}
