"use client";

import { useActionState, useState } from "react";
import { CampoAreaTexto, CampoSelecao, CampoTexto, paraOpcoesSelecao } from "@/components/CampoFormulario";
import { EditorPassos } from "@/components/EditorPassos";
import { RodapeFormulario } from "@/components/RodapeFormulario";
import { SelecoesEncadeadas } from "@/components/SelecoesEncadeadas";
import {
  ESTADO_INICIAL_FORMULARIO,
  type EstadoFormulario,
  type ModoFormulario,
} from "@/lib/estadoFormulario";
import { passoEmBranco, passosDosValores, passosSalvos } from "@/lib/passosFormulario";
import type { OpcoesProcedimento, ProcedimentoCadastrado } from "@/lib/procedimentosEquipamento";

interface PropriedadesFormularioProcedimento {
  acao: (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;
  modo: ModoFormulario;
  opcoes: OpcoesProcedimento;
  // Só no Editar: os procedimentos que podem ser escolhidos para edição.
  procedimentosCadastrados?: ProcedimentoCadastrado[];
}

type CampoProcedimento = Exclude<keyof ProcedimentoCadastrado, "id" | "passos">;

function textoOuVazio(valor: string | number | null | undefined) {
  return valor === null || valor === undefined ? "" : String(valor);
}

export function FormularioProcedimento({
  acao,
  modo,
  opcoes,
  procedimentosCadastrados = [],
}: PropriedadesFormularioProcedimento) {
  const [estado, enviar, enviando] = useActionState(acao, ESTADO_INICIAL_FORMULARIO);
  const [categoriaEscolhida, definirCategoriaEscolhida] = useState("");
  const [equipamentoEscolhido, definirEquipamentoEscolhido] = useState("");
  const [idSelecionado, definirIdSelecionado] = useState("");

  // O React limpa o formulário a cada resposta do servidor, mas o editor de passos guarda a lista na
  // própria memória. Contar as respostas e recriar os campos a cada uma faz os passos voltarem com os
  // valores certos (inclusive em dois erros seguidos, quando a situação continua "erro").
  const [ultimaResposta, definirUltimaResposta] = useState(estado);
  const [numeroResposta, definirNumeroResposta] = useState(0);
  if (estado !== ultimaResposta) {
    definirUltimaResposta(estado);
    definirNumeroResposta(numeroResposta + 1);
  }

  const procedimentoEmEdicao = procedimentosCadastrados.find(
    (procedimento) => String(procedimento.id) === idSelecionado,
  );
  const exibirCampos = modo === "registrar" || procedimentoEmEdicao !== undefined;

  // Se o procedimento aberto for salvo em outro equipamento, os selects de escolha acompanham o
  // lugar novo dele; sem isso, ele sumiria da lista e o formulário fecharia.
  const categoriaExibida = procedimentoEmEdicao
    ? String(procedimentoEmEdicao.categoriaEquipamentoId)
    : categoriaEscolhida;
  const equipamentoExibido = procedimentoEmEdicao ? String(procedimentoEmEdicao.equipamentoId) : equipamentoEscolhido;

  function escolher(categoria: string, equipamento: string, id: string) {
    definirCategoriaEscolhida(categoria);
    definirEquipamentoEscolhido(equipamento);
    definirIdSelecionado(id);
  }

  // No Editar, o erro só vale para o procedimento em que aconteceu: ao trocar de procedimento, ele some.
  const erroDaTelaAtual =
    estado.situacao === "erro" && (modo === "registrar" || estado.valores.id === idSelecionado);
  const erros = erroDaTelaAtual ? estado.erros : {};

  // Depois de um envio, o React limpa o formulário e o refaz com os valores iniciais: por isso o que
  // foi digitado volta como valor inicial quando há erro.
  const valorInicial = (campo: CampoProcedimento) =>
    erroDaTelaAtual ? (estado.valores[campo] ?? "") : textoOuVazio(procedimentoEmEdicao?.[campo]);

  let passosIniciais = [passoEmBranco("0")];
  if (erroDaTelaAtual) passosIniciais = passosDosValores(estado.valores);
  else if (procedimentoEmEdicao) passosIniciais = passosSalvos(procedimentoEmEdicao.passos);

  return (
    <div className="flex flex-col p-5 gap-6 bg-superficie border border-linha rounded-lg sm:p-8">
      {modo === "editar" && (
        // Fica fora do <form> para não ser limpa quando o React refaz o formulário após salvar.
        <fieldset>
          <legend className="mb-4 text-base font-semibold text-tinta">Escolha o procedimento</legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <CampoSelecao
              id="procedimento-em-edicao-categoria"
              rotulo="Categoria"
              opcoes={paraOpcoesSelecao(opcoes.categoriasEquipamento)}
              valor={categoriaExibida}
              aoMudar={(categoria) => escolher(categoria, "", "")}
            />
            <CampoSelecao
              id="procedimento-em-edicao-equipamento"
              rotulo="Equipamento"
              opcoes={paraOpcoesSelecao(
                opcoes.equipamentos.filter((equipamento) => String(equipamento.paiId) === categoriaExibida),
              )}
              valor={equipamentoExibido}
              aoMudar={(equipamento) => escolher(categoriaExibida, equipamento, "")}
              desativado={categoriaExibida === ""}
            />
            <CampoSelecao
              id="procedimento-em-edicao"
              rotulo="Procedimento"
              opcoes={procedimentosCadastrados
                .filter((procedimento) => String(procedimento.equipamentoId) === equipamentoExibido)
                .map((procedimento) => ({ valor: String(procedimento.id), rotulo: procedimento.titulo }))}
              valor={idSelecionado}
              aoMudar={(id) => escolher(categoriaExibida, equipamentoExibido, id)}
              desativado={equipamentoExibido === ""}
              erro={erros.id}
            />
          </div>
        </fieldset>
      )}

      {exibirCampos && (
        <form action={enviar} noValidate className="flex flex-col gap-5">
          {modo === "editar" && <input type="hidden" name="id" value={idSelecionado} />}

          {/* A chave recria os campos ao trocar de procedimento e a cada resposta, para mostrar os valores certos. */}
          <div key={`${idSelecionado}-${numeroResposta}`} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelecoesEncadeadas
                pai={{
                  id: "procedimento-categoria",
                  nome: "categoriaEquipamentoId",
                  rotulo: "Categoria",
                  opcoes: opcoes.categoriasEquipamento,
                  valorInicial: valorInicial("categoriaEquipamentoId"),
                  erro: erros.categoriaEquipamentoId,
                }}
                filha={{
                  id: "procedimento-equipamento",
                  nome: "equipamentoId",
                  rotulo: "Equipamento",
                  opcoes: opcoes.equipamentos,
                  valorInicial: valorInicial("equipamentoId"),
                  erro: erros.equipamentoId,
                }}
              />
              <CampoTexto
                id="procedimento-titulo"
                nome="titulo"
                rotulo="Título"
                exemplo="Ex.: Configuração NTRIP"
                valorInicial={valorInicial("titulo")}
                erro={erros.titulo}
                ocupaLinhaInteira
              />
              <CampoAreaTexto
                id="procedimento-descricao"
                nome="descricao"
                rotulo="Descrição"
                exemplo="Explique o que o procedimento faz."
                valorInicial={valorInicial("descricao")}
                erro={erros.descricao}
                ocupaLinhaInteira
              />
              <CampoTexto
                id="procedimento-software"
                nome="software"
                rotulo="Software"
                exemplo="Ex.: LandStar 8"
                opcional
                valorInicial={valorInicial("software")}
                erro={erros.software}
              />
              <CampoTexto
                id="procedimento-versao-software"
                nome="versaoSoftware"
                rotulo="Versão do software"
                exemplo="Ex.: 8.0.1.7"
                opcional
                valorInicial={valorInicial("versaoSoftware")}
                erro={erros.versaoSoftware}
              />
            </div>

            <EditorPassos idPrefixo="procedimento" passosIniciais={passosIniciais} erros={erros} />

            <CampoAreaTexto
              id="procedimento-observacao"
              nome="observacao"
              rotulo="Observação"
              opcional
              valorInicial={valorInicial("observacao")}
              erro={erros.observacao}
            />
          </div>

          <RodapeFormulario estado={estado} enviando={enviando} />
        </form>
      )}
    </div>
  );
}
