"use server";

import { auth } from "@clerk/nextjs/server";
import { refresh, updateTag } from "next/cache";
import { MARCADORES_CACHE } from "@/lib/consulta";
import { CODIGOS_PRISMA, codigoErroPrisma, constraintRecusada } from "@/lib/errosBanco";
import { MENSAGENS_SUCESSO, type EstadoFormulario, type ModoFormulario } from "@/lib/estadoFormulario";
import { errosComChaveDoPasso, passosDosValores, valoresDosPassos } from "@/lib/passosFormulario";
import { prisma } from "@/lib/prisma";
import {
  MENSAGENS,
  errosPorCampo,
  esquemaProcedimentoEquipamento,
  opcaoSelecionada,
} from "@/lib/validacoes";

const CAMPOS_PROCEDIMENTO = [
  "categoriaEquipamentoId",
  "equipamentoId",
  "titulo",
  "descricao",
  "software",
  "versaoSoftware",
  "observacao",
];

const CAMPO_POR_CONSTRAINT: Record<string, string> = {
  // O título só não pode se repetir no mesmo equipamento.
  uq_procedimentos_equipamento_equipamento_slug: "titulo",
  fk_procedimentos_equipamento_equipamento: "equipamentoId",
};

export async function salvarProcedimento(
  modo: ModoFormulario,
  _estadoAnterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  // Só quem entrou no painel pode gravar. As páginas também são protegidas (src/proxy.ts), mas a ação
  // pode ser chamada direto, sem passar pela página.
  await auth.protect();
  const campos = [...(modo === "editar" ? ["id"] : []), ...CAMPOS_PROCEDIMENTO];
  const passos = passosDosValores(
    Object.fromEntries([...formulario.entries()].map(([campo, valor]) => [campo, String(valor)])),
  );
  const valores = {
    ...Object.fromEntries(campos.map((campo) => [campo, String(formulario.get(campo) ?? "")])),
    ...valoresDosPassos(passos),
  };
  const falhar = (erros: Record<string, string>): EstadoFormulario => ({ situacao: "erro", erros, valores });

  const idEscolhido = modo === "editar" ? opcaoSelecionada.safeParse(valores.id) : undefined;
  // A categoria não é gravada: na tela ela só filtra os equipamentos. Mesmo assim precisa estar
  // escolhida, senão o Equipamento fica bloqueado.
  const categoriaEscolhida = opcaoSelecionada.safeParse(valores.categoriaEquipamentoId);
  const validacao = esquemaProcedimentoEquipamento.safeParse({ ...valores, passos });
  const erros = {
    ...(idEscolhido?.success === false && { id: MENSAGENS.selecione }),
    ...(!categoriaEscolhida.success && { categoriaEquipamentoId: MENSAGENS.selecione }),
    ...(!validacao.success && errosComChaveDoPasso(errosPorCampo(validacao.error), passos)),
  };
  if (!validacao.success || Object.keys(erros).length > 0) return falhar(erros);

  const procedimento = validacao.data;
  try {
    if (idEscolhido?.success) {
      await prisma.procedimentoEquipamento.update({ where: { id: idEscolhido.data }, data: procedimento });
    } else {
      await prisma.procedimentoEquipamento.create({ data: procedimento });
    }
  } catch (erro) {
    const campo = CAMPO_POR_CONSTRAINT[constraintRecusada(erro) ?? ""];
    switch (codigoErroPrisma(erro)) {
      case CODIGOS_PRISMA.valorRepetido:
        if (campo === "titulo") return falhar({ titulo: MENSAGENS.jaExiste(procedimento.titulo) });
        break;
      // O equipamento escolhido deixou de existir entre abrir a tela e salvar.
      case CODIGOS_PRISMA.ligacaoInexistente:
        if (campo) return falhar({ [campo]: MENSAGENS.selecione });
        break;
      case CODIGOS_PRISMA.registroInexistente:
        return falhar({ id: MENSAGENS.selecione });
    }
    throw erro;
  }

  // Atualiza as listas da tela (o select do Editar passa a mostrar o título novo).
  refresh();
  // Renova na hora as páginas de consulta que mostram esse assunto.
  updateTag(MARCADORES_CACHE.procedimentos);
  return {
    situacao: "sucesso",
    mensagem: MENSAGENS_SUCESSO[modo],
    erros: {},
    valores: modo === "registrar" ? {} : valores,
  };
}
