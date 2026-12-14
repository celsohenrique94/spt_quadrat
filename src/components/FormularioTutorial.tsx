"use client";

import { useActionState, useState } from "react";
import { BuscaRegistro } from "@/components/BuscaRegistro";
import { CampoAreaTexto, CampoTexto } from "@/components/CampoFormulario";
import { EditorPassos } from "@/components/EditorPassos";
import { RodapeFormulario } from "@/components/RodapeFormulario";
import { SelecoesEncadeadas } from "@/components/SelecoesEncadeadas";
import {
  ESTADO_INICIAL_FORMULARIO,
  type EstadoFormulario,
  type ModoFormulario,
} from "@/lib/estadoFormulario";
import { useNumeroResposta } from "@/lib/useNumeroResposta";
import { passoEmBranco, passosDosValores, passosSalvos } from "@/lib/passosFormulario";
import type { OpcoesTutorial, TutorialCadastrado } from "@/lib/tutoriais";
import { useFormularioAlterado } from "@/lib/useFormularioAlterado";

interface PropriedadesFormularioTutorial {
  acao: (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;
  modo: ModoFormulario;
  opcoes: OpcoesTutorial;
  // Só no Editar: os tutoriais que podem ser escolhidos para edição.
  tutoriaisCadastrados?: TutorialCadastrado[];
}

type CampoTutorial = Exclude<keyof TutorialCadastrado, "id" | "softwareNome" | "passos">;

function textoOuVazio(valor: string | number | null | undefined) {
  return valor === null || valor === undefined ? "" : String(valor);
}

export function FormularioTutorial({
  acao,
  modo,
  opcoes,
  tutoriaisCadastrados = [],
}: PropriedadesFormularioTutorial) {
  const [estado, enviar, enviando] = useActionState(acao, ESTADO_INICIAL_FORMULARIO);
  const [idSelecionado, definirIdSelecionado] = useState("");

  const numeroResposta = useNumeroResposta(estado);

  const tutorialEmEdicao = tutoriaisCadastrados.find((tutorial) => String(tutorial.id) === idSelecionado);
  const { refFormulario, alterado, aoMudarFormulario } = useFormularioAlterado(tutorialEmEdicao);
  const exibirCampos = modo === "registrar" || tutorialEmEdicao !== undefined;

  // No Editar, o erro só vale para o tutorial em que aconteceu: ao trocar de tutorial, ele some.
  const erroDaTelaAtual =
    estado.situacao === "erro" && (modo === "registrar" || estado.valores.id === idSelecionado);
  const erros = erroDaTelaAtual ? estado.erros : {};

  // Depois de um envio, o React limpa o formulário e o refaz com os valores iniciais: por isso o que
  // foi digitado volta como valor inicial quando há erro.
  const valorInicial = (campo: CampoTutorial) =>
    erroDaTelaAtual ? (estado.valores[campo] ?? "") : textoOuVazio(tutorialEmEdicao?.[campo]);

  let passosIniciais = [passoEmBranco("0")];
  if (erroDaTelaAtual) passosIniciais = passosDosValores(estado.valores);
  else if (tutorialEmEdicao) passosIniciais = passosSalvos(tutorialEmEdicao.passos);

  return (
    <div className="flex flex-col p-5 gap-6 bg-superficie border border-linha rounded-lg sm:p-8">
      {modo === "editar" && (
        // Fica fora do <form> para não ser limpa quando o React refaz o formulário após salvar.
        <BuscaRegistro
          id="tutorial-em-edicao"
          rotulo="Buscar título ou rótulo"
          exemplo="Ex.: superfície"
          registros={tutoriaisCadastrados.map((tutorial) => ({
            id: String(tutorial.id),
            etiqueta: tutorial.softwareNome,
            nome: tutorial.titulo,
            outrosTermos: tutorial.rotulo,
          }))}
          idSelecionado={idSelecionado}
          aoSelecionar={definirIdSelecionado}
          erro={erros.id}
        />
      )}

      {exibirCampos && (
        <form ref={refFormulario} onChange={aoMudarFormulario} action={enviar} noValidate className="flex flex-col gap-5">
          {modo === "editar" && <input type="hidden" name="id" value={idSelecionado} />}

          {/* A chave recria os campos ao trocar de tutorial e a cada resposta, para mostrar os valores certos. */}
          <div key={`${idSelecionado}-${numeroResposta}`} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelecoesEncadeadas
                pai={{
                  id: "tutorial-software",
                  nome: "softwareId",
                  rotulo: "Software",
                  opcoes: opcoes.softwares,
                  valorInicial: valorInicial("softwareId"),
                  erro: erros.softwareId,
                  semCadastro: { tabela: "softwares" },
                }}
                filha={{
                  id: "tutorial-categoria",
                  nome: "categoriaTutorialId",
                  rotulo: "Categoria",
                  opcoes: opcoes.categoriasTutorial,
                  valorInicial: valorInicial("categoriaTutorialId"),
                  erro: erros.categoriaTutorialId,
                  semCadastro: {
                    tabela: "categorias-tutorial",
                    mensagem: "Nenhuma categoria de tutorial cadastrada neste software.",
                  },
                }}
              />
              <CampoTexto
                id="tutorial-rotulo"
                nome="rotulo"
                rotulo="Rótulo"
                exemplo="Ex.: SUPERFÍCIE"
                valorInicial={valorInicial("rotulo")}
                erro={erros.rotulo}
              />
              <CampoTexto
                id="tutorial-titulo"
                nome="titulo"
                rotulo="Título"
                exemplo="Ex.: Criar Superfície"
                valorInicial={valorInicial("titulo")}
                erro={erros.titulo}
              />
              <CampoTexto
                id="tutorial-comando"
                nome="comando"
                rotulo="Comando"
                exemplo="Ex.: Create Surface"
                opcional
                valorInicial={valorInicial("comando")}
                erro={erros.comando}
                ocupaLinhaInteira
              />
              <CampoAreaTexto
                id="tutorial-descricao"
                nome="descricao"
                rotulo="Descrição"
                exemplo="Explique para que serve o tutorial."
                valorInicial={valorInicial("descricao")}
                erro={erros.descricao}
                ocupaLinhaInteira
              />
              <CampoTexto
                id="tutorial-link-video"
                nome="linkVideo"
                rotulo="Vídeo do tutorial (YouTube)"
                tipo="url"
                exemplo="https://youtu.be/..."
                opcional
                valorInicial={valorInicial("linkVideo")}
                erro={erros.linkVideo}
                ocupaLinhaInteira
              />
            </div>

            <EditorPassos idPrefixo="tutorial" passosIniciais={passosIniciais} erros={erros} />

            <CampoAreaTexto
              id="tutorial-observacao"
              nome="observacao"
              rotulo="Observação"
              opcional
              valorInicial={valorInicial("observacao")}
              erro={erros.observacao}
            />
          </div>

          <RodapeFormulario estado={estado} enviando={enviando} semAlteracoes={modo === "editar" && !alterado} />
        </form>
      )}
    </div>
  );
}
