"use client";

import { useActionState, useState } from "react";
import {
  CampoAreaTexto,
  CampoSelecao,
  CampoTexto,
  paraOpcoesSelecao,
} from "@/components/CampoFormulario";
import { RodapeFormulario } from "@/components/RodapeFormulario";
import {
  ESTADO_INICIAL_FORMULARIO,
  type EstadoFormulario,
  type ModoFormulario,
} from "@/lib/estadoFormulario";
import type { OpcoesTemplate, TemplateCadastrado } from "@/lib/templatesMateriais";
import { useFormularioAlterado } from "@/lib/useFormularioAlterado";

interface PropriedadesFormularioTemplate {
  acao: (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;
  modo: ModoFormulario;
  opcoes: OpcoesTemplate;
  // Só no Editar: os templates que podem ser escolhidos para edição.
  templatesCadastrados?: TemplateCadastrado[];
}

export function FormularioTemplate({
  acao,
  modo,
  opcoes,
  templatesCadastrados = [],
}: PropriedadesFormularioTemplate) {
  const [estado, enviar, enviando] = useActionState(acao, ESTADO_INICIAL_FORMULARIO);
  const [idSelecionado, definirIdSelecionado] = useState("");

  const templateEmEdicao = templatesCadastrados.find((template) => String(template.id) === idSelecionado);
  const { refFormulario, alterado, aoMudarFormulario } = useFormularioAlterado(templateEmEdicao);
  const exibirCampos = modo === "registrar" || templateEmEdicao !== undefined;

  // No Editar, o erro só vale para o template em que aconteceu: ao trocar de template, ele some.
  const erroDaTelaAtual =
    estado.situacao === "erro" && (modo === "registrar" || estado.valores.id === idSelecionado);
  const erros = erroDaTelaAtual ? estado.erros : {};

  // Depois de um envio, o React limpa o formulário e o refaz com os valores iniciais: por isso o que
  // foi digitado volta como valor inicial quando há erro.
  function valorInicial(campo: keyof TemplateCadastrado) {
    if (erroDaTelaAtual) return estado.valores[campo] ?? "";
    const valorSalvo = templateEmEdicao?.[campo];
    return valorSalvo === undefined || valorSalvo === null ? "" : String(valorSalvo);
  }

  return (
    <div className="flex flex-col p-5 gap-5 bg-superficie border border-linha rounded-lg sm:p-8">
      {modo === "editar" && (
        // Fica fora do <form> para não ser limpo quando o React refaz o formulário após salvar.
        <CampoSelecao
          id="template-em-edicao"
          rotulo="Template cadastrado"
          opcoes={templatesCadastrados.map((template) => ({ valor: String(template.id), rotulo: template.titulo }))}
          valor={idSelecionado}
          aoMudar={definirIdSelecionado}
          erro={erros.id}
        />
      )}

      {exibirCampos && (
        <form ref={refFormulario} onChange={aoMudarFormulario} action={enviar} noValidate className="flex flex-col gap-5">
          {modo === "editar" && <input type="hidden" name="id" value={idSelecionado} />}

          {/* A chave recria os campos ao trocar de template ou depois de salvar, para mostrar os valores certos. */}
          <div key={`${idSelecionado}-${estado.situacao}`} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CampoTexto
              id="template-titulo"
              nome="titulo"
              rotulo="Título"
              exemplo="Ex.: Template Levantamento Cadastral"
              valorInicial={valorInicial("titulo")}
              erro={erros.titulo}
              ocupaLinhaInteira
            />
            <CampoSelecao
              id="template-contrato"
              nome="contratoId"
              rotulo="Contrato"
              opcoes={paraOpcoesSelecao(opcoes.contratos)}
              valorInicial={valorInicial("contratoId")}
              erro={erros.contratoId}
              semCadastro={{ tabela: "contratos" }}
            />
            <CampoSelecao
              id="template-atividade"
              nome="atividadeId"
              rotulo="Atividade"
              opcoes={paraOpcoesSelecao(opcoes.atividades)}
              valorInicial={valorInicial("atividadeId")}
              erro={erros.atividadeId}
              semCadastro={{ tabela: "atividades" }}
            />
            <CampoSelecao
              id="template-tipo-arquivo"
              nome="tipoArquivoId"
              rotulo="Tipo de arquivo"
              opcoes={paraOpcoesSelecao(opcoes.tiposArquivo)}
              valorInicial={valorInicial("tipoArquivoId")}
              erro={erros.tipoArquivoId}
              semCadastro={{ tabela: "tipos-arquivo" }}
            />
            <CampoTexto
              id="template-versao"
              nome="versao"
              rotulo="Versão"
              exemplo="Ex.: 2026.1"
              valorInicial={valorInicial("versao")}
              erro={erros.versao}
            />
            <CampoTexto
              id="template-link-download"
              nome="linkDownload"
              rotulo="Link de download (Google Drive)"
              tipo="url"
              exemplo="https://drive.google.com/..."
              valorInicial={valorInicial("linkDownload")}
              erro={erros.linkDownload}
              ocupaLinhaInteira
            />
            <CampoAreaTexto
              id="template-descricao"
              nome="descricao"
              rotulo="Descrição"
              exemplo="Explique o que o arquivo contém."
              valorInicial={valorInicial("descricao")}
              erro={erros.descricao}
              ocupaLinhaInteira
            />
            <CampoAreaTexto
              id="template-observacao"
              nome="observacao"
              rotulo="Observação"
              opcional
              valorInicial={valorInicial("observacao")}
              erro={erros.observacao}
              ocupaLinhaInteira
            />
          </div>

          <RodapeFormulario estado={estado} enviando={enviando} semAlteracoes={modo === "editar" && !alterado} />
        </form>
      )}
    </div>
  );
}
