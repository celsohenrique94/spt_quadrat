"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { CampoTexto } from "@/components/CampoFormulario";
import { ESTADO_INICIAL_FORMULARIO, MENSAGENS_FALHA, type EstadoFormulario } from "@/lib/estadoFormulario";

type AcaoFinalizacao = (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;

const CLASSES_BOTAO =
  "inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold border rounded-md cursor-pointer transition-colors";
const CLASSES_BOTAO_MARCA = `${CLASSES_BOTAO} text-sobre-marca bg-marca border-marca hover:bg-marca-forte`;
// text-fundo: branco no tema claro e escuro no tema escuro, onde o verde e o vermelho ficam claros.
const CLASSES_BOTAO_CONCLUIR = `${CLASSES_BOTAO} text-fundo bg-sucesso border-sucesso hover:opacity-90`;
const CLASSES_BOTAO_CANCELAR = `${CLASSES_BOTAO} text-fundo bg-erro border-erro hover:opacity-90`;
const CLASSES_BOTAO_NEUTRO = `${CLASSES_BOTAO} text-tinta bg-superficie border-linha-forte hover:bg-sutil-forte`;

const TEXTOS_FINALIZACAO = {
  concluir: {
    botao: "Concluir",
    titulo: "Concluir a OS",
    aviso: "Depois de concluída, a OS não pode mais ser editada nem voltar para Em andamento.",
    confirmar: "Concluir OS",
    classes: CLASSES_BOTAO_CONCLUIR,
  },
  cancelar: {
    botao: "Cancelar OS",
    titulo: "Cancelar a OS",
    aviso: "Depois de cancelada, a OS não pode mais ser editada nem voltar para Em andamento.",
    confirmar: "Cancelar OS",
    classes: CLASSES_BOTAO_CANCELAR,
  },
};

interface PropriedadesConfirmacao {
  numero: number;
  tipo: keyof typeof TEXTOS_FINALIZACAO;
  acao: AcaoFinalizacao;
}

// Concluir e cancelar travam a OS para sempre: quem confirma digita o número dela.
function ConfirmacaoFinalizacao({ numero, tipo, acao }: PropriedadesConfirmacao) {
  const [estado, enviar, enviando] = useActionState(acao, ESTADO_INICIAL_FORMULARIO);
  const [numeroDigitado, definirNumeroDigitado] = useState("");
  const janela = useRef<HTMLDialogElement>(null);
  const roteador = useRouter();
  const textos = TEXTOS_FINALIZACAO[tipo];
  const numeroConfere = numeroDigitado.trim() === String(numero);
  const erros = estado.situacao === "erro" ? estado.erros : {};

  function abrir() {
    definirNumeroDigitado("");
    janela.current?.showModal();
  }

  // A OS foi finalizada em outra aba: ao fechar a janela (Voltar ou Esc), a página é recarregada e passa a
  // mostrar a OS como ela está, sem os botões que não valem mais. O aviso fica na janela até ela ser fechada.
  function aoFechar() {
    if (estado.mensagem === MENSAGENS_FALHA.ordemFinalizada) roteador.refresh();
  }

  return (
    <>
      <button type="button" onClick={abrir} className={textos.classes}>
        {textos.botao}
      </button>
      <dialog
        ref={janela}
        onClose={aoFechar}
        aria-labelledby={`${tipo}-titulo`}
        className="w-[min(28rem,calc(100vw-2rem))] m-auto text-texto bg-superficie border border-linha rounded-lg shadow-xl backdrop:bg-black/50"
      >
        <form action={enviar} noValidate className="flex flex-col p-5 gap-4 sm:p-6">
          <h2 id={`${tipo}-titulo`} className="text-lg font-bold text-tinta">
            {textos.titulo} nº {numero}
          </h2>
          <p className="text-sm text-suave">{textos.aviso}</p>
          {/* A chave recria o campo do tempo depois do envio, para mostrar o valor certo. */}
          <div key={estado.situacao} className="flex flex-col gap-4">
            {tipo === "concluir" && (
              <CampoTexto
                id={`${tipo}-tempo-servico`}
                nome="tempoServicoDias"
                rotulo="Tempo de serviço (dias corridos)"
                exemplo="Ex.: 15"
                valorInicial={estado.situacao === "erro" ? estado.valores.tempoServicoDias : ""}
                erro={erros.tempoServicoDias}
              />
            )}
            <CampoTexto
              id={`${tipo}-numero-confirmado`}
              nome="numeroConfirmado"
              rotulo={`Digite ${numero} para confirmar`}
              valor={numeroDigitado}
              aoMudar={definirNumeroDigitado}
              erro={erros.numeroConfirmado}
            />
          </div>
          <div className="flex flex-wrap justify-end pt-4 gap-3 border-t border-linha">
            <button type="button" onClick={() => janela.current?.close()} className={CLASSES_BOTAO_NEUTRO}>
              Voltar
            </button>
            <button
              type="submit"
              disabled={!numeroConfere || enviando}
              className={`${textos.classes} disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {enviando ? "Salvando…" : textos.confirmar}
            </button>
          </div>
          {estado.mensagem && (
            <p aria-live="polite" className="text-sm font-semibold text-erro">
              {estado.mensagem}
            </p>
          )}
        </form>
      </dialog>
    </>
  );
}

interface PropriedadesAcoesOrdemServico {
  numero: number;
  // Só na OS em andamento: concluída e cancelada não são mais alteradas.
  finalizacao?: { concluir: AcaoFinalizacao; cancelar: AcaoFinalizacao };
}

export function AcoesOrdemServico({ numero, finalizacao }: PropriedadesAcoesOrdemServico) {
  return (
    <div className="flex flex-wrap gap-3 print:hidden">
      <button type="button" onClick={() => window.print()} className={CLASSES_BOTAO_MARCA}>
        Imprimir
      </button>
      {finalizacao && (
        <>
          <Link href={`/admin/ordens-servico/${numero}/editar`} className={CLASSES_BOTAO_MARCA}>
            Editar
          </Link>
          <ConfirmacaoFinalizacao numero={numero} tipo="concluir" acao={finalizacao.concluir} />
          <ConfirmacaoFinalizacao numero={numero} tipo="cancelar" acao={finalizacao.cancelar} />
        </>
      )}
    </div>
  );
}
