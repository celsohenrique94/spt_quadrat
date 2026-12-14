"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh } from "next/cache";
import { CODIGOS_PRISMA, codigoErroPrisma, constraintRecusada } from "@/lib/errosBanco";
import { MENSAGENS_SUCESSO, type EstadoFormulario, type ModoFormulario } from "@/lib/estadoFormulario";
import { prisma } from "@/lib/prisma";
import { MENSAGENS, errosPorCampo, esquemaTemplateMaterial, opcaoSelecionada } from "@/lib/validacoes";

const CAMPOS_FORMULARIO = [
  "titulo",
  "contratoId",
  "atividadeId",
  "tipoArquivoId",
  "versao",
  "linkDownload",
  "descricao",
  "observacao",
];

// Quando a opÃ§Ã£o escolhida deixa de existir entre abrir a tela e salvar, o banco diz qual ligaÃ§Ã£o falhou.
const CAMPO_POR_LIGACAO: Record<string, string> = {
  fk_templates_materiais_contrato: "contratoId",
  fk_templates_materiais_atividade: "atividadeId",
  fk_templates_materiais_tipo_arquivo: "tipoArquivoId",
};

export async function salvarTemplate(
  modo: ModoFormulario,
  _estadoAnterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  // SÃ³ quem entrou no painel pode gravar. As pÃ¡ginas tambÃ©m sÃ£o protegidas (src/proxy.ts), mas a aÃ§Ã£o
  // pode ser chamada direto, sem passar pela pÃ¡gina.
  await auth.protect();
  const campos = modo === "editar" ? ["id", ...CAMPOS_FORMULARIO] : CAMPOS_FORMULARIO;
  const valores = Object.fromEntries(campos.map((campo) => [campo, String(formulario.get(campo) ?? "")]));
  const falhar = (erros: Record<string, string>): EstadoFormulario => ({ situacao: "erro", erros, valores });

  const idEscolhido = modo === "editar" ? opcaoSelecionada.safeParse(valores.id) : undefined;
  const validacao = esquemaTemplateMaterial.safeParse(valores);
  const erros = {
    ...(idEscolhido?.success === false && { id: MENSAGENS.selecione }),
    ...(!validacao.success && errosPorCampo(validacao.error)),
  };
  if (!validacao.success || Object.keys(erros).length > 0) return falhar(erros);

  const dados = validacao.data;
  try {
    if (idEscolhido?.success) {
      await prisma.templateMaterial.update({ where: { id: idEscolhido.data }, data: dados });
    } else {
      await prisma.templateMaterial.create({ data: dados });
    }
  } catch (erro) {
    switch (codigoErroPrisma(erro)) {
      case CODIGOS_PRISMA.valorRepetido:
        return falhar({ titulo: MENSAGENS.jaExiste(dados.titulo) });
      case CODIGOS_PRISMA.ligacaoInexistente: {
        const campo = CAMPO_POR_LIGACAO[constraintRecusada(erro) ?? ""];
        if (campo) return falhar({ [campo]: MENSAGENS.selecione });
        break;
      }
      case CODIGOS_PRISMA.registroInexistente:
        return falhar({ id: MENSAGENS.selecione });
    }
    throw erro;
  }

  // Atualiza as listas da tela (o select do Editar passa a mostrar o tÃ­tulo novo).
  refresh();
  return {
    situacao: "sucesso",
    mensagem: MENSAGENS_SUCESSO[modo],
    erros: {},
    valores: modo === "registrar" ? {} : valores,
  };
}
