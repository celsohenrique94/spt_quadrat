"use client";

import { useActionState, useState } from "react";
import { CampoSelecao, CampoTexto, paraOpcoesSelecao } from "@/components/CampoFormulario";
import { RodapeFormulario } from "@/components/RodapeFormulario";
import {
  ESTADO_INICIAL_FORMULARIO,
  type EstadoFormulario,
  type ModoFormulario,
} from "@/lib/estadoFormulario";
import type { ChaveTabelaOpcao } from "@/lib/listaTabelasOpcoes";
import type { OpcaoCadastrada } from "@/lib/tabelasOpcoes";
import { useFormularioAlterado } from "@/lib/useFormularioAlterado";

interface PaiFormulario {
  campo: string;
  rotulo: string;
  tabela: ChaveTabelaOpcao;
  opcoes: OpcaoCadastrada[];
}

interface PropriedadesFormularioOpcao {
  acao: (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;
  modo: ModoFormulario;
  exemplo: string;
  pai?: PaiFormulario;
  // Só no Editar: as opções que podem ser escolhidas para edição.
  opcoesCadastradas?: OpcaoCadastrada[];
}

export function FormularioOpcao({
  acao,
  modo,
  exemplo,
  pai,
  opcoesCadastradas = [],
}: PropriedadesFormularioOpcao) {
  const [estado, enviar, enviando] = useActionState(acao, ESTADO_INICIAL_FORMULARIO);
  const [idSelecionado, definirIdSelecionado] = useState("");

  const opcaoEmEdicao = opcoesCadastradas.find((opcao) => String(opcao.id) === idSelecionado);
  const { refFormulario, alterado, aoMudarFormulario } = useFormularioAlterado(opcaoEmEdicao);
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
        <form ref={refFormulario} onChange={aoMudarFormulario} action={enviar} noValidate className="flex flex-col gap-5">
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
                semCadastro={{ tabela: pai.tabela }}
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

          <RodapeFormulario estado={estado} enviando={enviando} semAlteracoes={modo === "editar" && !alterado} />
        </form>
      )}
    </div>
  );
}
