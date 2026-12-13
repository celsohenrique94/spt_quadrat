"use client";

import { useActionState, useState } from "react";
import { CampoSelecao, CampoTexto, type OpcaoSelecao } from "@/components/CampoFormulario";
import type {
  EstadoFormularioOpcao,
  ModoFormularioOpcao,
} from "@/app/admin/opcoes/acoes";
import type { OpcaoCadastrada } from "@/lib/tabelasOpcoes";

const ESTADO_INICIAL: EstadoFormularioOpcao = { situacao: "inicial", erros: {}, valores: {} };

interface PaiFormulario {
  campo: string;
  rotulo: string;
  opcoes: OpcaoCadastrada[];
}

interface PropriedadesFormularioOpcao {
  acao: (estado: EstadoFormularioOpcao, formulario: FormData) => Promise<EstadoFormularioOpcao>;
  modo: ModoFormularioOpcao;
  exemplo: string;
  pai?: PaiFormulario;
  // Só no Editar: as opções que podem ser escolhidas para edição.
  opcoesCadastradas?: OpcaoCadastrada[];
}

function paraOpcoesSelecao(opcoes: OpcaoCadastrada[]): OpcaoSelecao[] {
  return opcoes.map((opcao) => ({ valor: String(opcao.id), rotulo: opcao.nome }));
}

export function FormularioOpcao({
  acao,
  modo,
  exemplo,
  pai,
  opcoesCadastradas = [],
}: PropriedadesFormularioOpcao) {
  const [estado, enviar, enviando] = useActionState(acao, ESTADO_INICIAL);
  const [idSelecionado, definirIdSelecionado] = useState("");

  const opcaoEmEdicao = opcoesCadastradas.find((opcao) => String(opcao.id) === idSelecionado);
  const exibirCampos = modo === "registrar" || opcaoEmEdicao !== undefined;

  // No Editar, o erro só vale para a opção em que aconteceu: ao trocar de opção, ele some.
  const erroDaTelaAtual =
    estado.situacao === "erro" && (modo === "registrar" || estado.valores.id === idSelecionado);
  const erros = erroDaTelaAtual ? estado.erros : {};

  // Depois de um envio, o React limpa o formulário e o refaz com os valores iniciais: por isso o que
  // foi digitado volta como valor inicial quando há erro.
  const valoresDigitados = erroDaTelaAtual ? estado.valores : undefined;

  const valorInicialNome = valoresDigitados?.nome ?? opcaoEmEdicao?.nome ?? "";
  const valorInicialPai =
    (pai && valoresDigitados?.[pai.campo]) ?? (opcaoEmEdicao?.paiId ? String(opcaoEmEdicao.paiId) : "");

  return (
    <div className="flex flex-col p-5 gap-5 bg-superficie border border-linha rounded-lg sm:p-8">
      {modo === "editar" && (
        // Fica fora do <form> para não ser limpa quando o React refaz o formulário após salvar.
        <CampoSelecao
          id="opcao-em-edicao"
          rotulo="Opção cadastrada"
          opcoes={paraOpcoesSelecao(opcoesCadastradas)}
          valor={idSelecionado}
          aoMudar={definirIdSelecionado}
          erro={erros.id}
        />
      )}

      {exibirCampos && (
        <form action={enviar} noValidate className="flex flex-col gap-5">
          {modo === "editar" && <input type="hidden" name="id" value={idSelecionado} />}

          {/* A chave recria os campos ao trocar de opção ou depois de salvar, para mostrar os valores certos. */}
          <div key={`${idSelecionado}-${estado.situacao}`} className="flex flex-col gap-4">
            {pai && (
              <CampoSelecao
                id={`opcao-${pai.campo}`}
                nome={pai.campo}
                rotulo={pai.rotulo}
                opcoes={paraOpcoesSelecao(pai.opcoes)}
                valorInicial={valorInicialPai}
                erro={erros[pai.campo]}
              />
            )}
            <CampoTexto
              id="opcao-nome"
              nome="nome"
              rotulo="Nome"
              exemplo={exemplo}
              valorInicial={valorInicialNome}
              erro={erros.nome}
            />
          </div>

          <div className="flex flex-col items-start pt-4 gap-2 border-t border-linha">
            <button
              type="submit"
              disabled={enviando}
              className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-sobre-marca bg-marca border border-marca rounded-md cursor-pointer transition-colors hover:bg-marca-forte disabled:opacity-60 disabled:cursor-wait"
            >
              {enviando ? "Salvando…" : "Salvar"}
            </button>
            <p aria-live="polite" className="text-sm font-semibold text-sucesso">
              {estado.situacao === "sucesso" && estado.mensagem}
            </p>
          </div>
        </form>
      )}
    </div>
  );
}
