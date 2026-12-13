"use client";

import { useActionState, useState } from "react";
import { BuscaRegistro } from "@/components/BuscaRegistro";
import {
  CampoAreaTexto,
  CampoSelecao,
  CampoTexto,
  paraOpcoesSelecao,
} from "@/components/CampoFormulario";
import { CampoImagem } from "@/components/CampoImagem";
import { RodapeFormulario } from "@/components/RodapeFormulario";
import type { ElementoCadastrado, OpcoesElemento } from "@/lib/elementosCampo";
import {
  ESTADO_INICIAL_FORMULARIO,
  type EstadoFormulario,
  type ModoFormulario,
} from "@/lib/estadoFormulario";

interface PropriedadesFormularioElemento {
  acao: (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;
  modo: ModoFormulario;
  opcoes: OpcoesElemento;
  // Só no Editar: os elementos que podem ser escolhidos para edição.
  elementosCadastrados?: ElementoCadastrado[];
}

type CampoElemento = Exclude<keyof ElementoCadastrado, "id" | "representacaoDesenho">;
type CampoDesenho = keyof NonNullable<ElementoCadastrado["representacaoDesenho"]>;

function textoOuVazio(valor: string | number | null | undefined) {
  return valor === null || valor === undefined ? "" : String(valor);
}

export function FormularioElemento({
  acao,
  modo,
  opcoes,
  elementosCadastrados = [],
}: PropriedadesFormularioElemento) {
  const [estado, enviar, enviando] = useActionState(acao, ESTADO_INICIAL_FORMULARIO);
  const [idSelecionado, definirIdSelecionado] = useState("");

  // O React limpa o formulário a cada resposta do servidor, mas o campo de imagem guarda o link na
  // própria memória. Contar as respostas e recriar os campos a cada uma faz o link voltar com o valor
  // certo (ex.: em dois registros seguidos, o segundo começa sem a imagem do primeiro).
  const [ultimaResposta, definirUltimaResposta] = useState(estado);
  const [numeroResposta, definirNumeroResposta] = useState(0);
  if (estado !== ultimaResposta) {
    definirUltimaResposta(estado);
    definirNumeroResposta(numeroResposta + 1);
  }

  const elementoEmEdicao = elementosCadastrados.find((elemento) => String(elemento.id) === idSelecionado);
  const exibirCampos = modo === "registrar" || elementoEmEdicao !== undefined;

  // No Editar, o erro só vale para o elemento em que aconteceu: ao trocar de elemento, ele some.
  const erroDaTelaAtual =
    estado.situacao === "erro" && (modo === "registrar" || estado.valores.id === idSelecionado);
  const erros = erroDaTelaAtual ? estado.erros : {};

  // Depois de um envio, o React limpa o formulário e o refaz com os valores iniciais: por isso o que
  // foi digitado volta como valor inicial quando há erro.
  const valorInicialCampo = (campo: CampoElemento) =>
    erroDaTelaAtual ? (estado.valores[campo] ?? "") : textoOuVazio(elementoEmEdicao?.[campo]);
  const valorInicialDesenho = (campo: CampoDesenho) =>
    erroDaTelaAtual
      ? (estado.valores[`desenho.${campo}`] ?? "")
      : textoOuVazio(elementoEmEdicao?.representacaoDesenho?.[campo]);

  return (
    <div className="flex flex-col p-5 gap-6 bg-superficie border border-linha rounded-lg sm:p-8">
      {modo === "editar" && (
        // Fica fora do <form> para não ser limpa quando o React refaz o formulário após salvar.
        <BuscaRegistro
          id="elemento-em-edicao"
          rotulo="Buscar código ou nome"
          exemplo="Ex.: MF I, meio-fio"
          registros={elementosCadastrados.map((elemento) => ({
            id: String(elemento.id),
            etiqueta: elemento.codigo,
            nome: elemento.nome,
          }))}
          idSelecionado={idSelecionado}
          aoSelecionar={definirIdSelecionado}
          erro={erros.id}
        />
      )}

      {exibirCampos && (
        <form action={enviar} noValidate className="flex flex-col gap-6">
          {modo === "editar" && <input type="hidden" name="id" value={idSelecionado} />}

          {/* A chave recria os campos ao trocar de elemento e a cada resposta, para mostrar os valores certos. */}
          <div key={`${idSelecionado}-${numeroResposta}`} className="flex flex-col gap-6">
            <fieldset>
              <legend className="mb-4 text-base font-semibold text-tinta">Campo</legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <CampoTexto
                  id="elemento-codigo"
                  nome="codigo"
                  rotulo="Código (também é a layer)"
                  exemplo="Ex.: PST QD"
                  valorInicial={valorInicialCampo("codigo")}
                  erro={erros.codigo}
                />
                <CampoTexto
                  id="elemento-nome"
                  nome="nome"
                  rotulo="Nome"
                  exemplo="Ex.: Poste Quadrado"
                  valorInicial={valorInicialCampo("nome")}
                  erro={erros.nome}
                />
                <CampoSelecao
                  id="elemento-tipo"
                  nome="tipoElementoId"
                  rotulo="Tipo"
                  opcoes={paraOpcoesSelecao(opcoes.tiposElemento)}
                  valorInicial={valorInicialCampo("tipoElementoId")}
                  erro={erros.tipoElementoId}
                />
                <CampoSelecao
                  id="elemento-categoria"
                  nome="categoriaElementoId"
                  rotulo="Categoria"
                  opcoes={paraOpcoesSelecao(opcoes.categoriasElemento)}
                  valorInicial={valorInicialCampo("categoriaElementoId")}
                  erro={erros.categoriaElementoId}
                />
                <CampoAreaTexto
                  id="elemento-descricao"
                  nome="descricao"
                  rotulo="Orientações de campo"
                  exemplo="Descreva como o elemento deve ser coletado em campo."
                  opcional
                  valorInicial={valorInicialCampo("descricao")}
                  erro={erros.descricao}
                  ocupaLinhaInteira
                />
                <CampoImagem
                  id="elemento-link-foto"
                  nome="linkFoto"
                  rotulo="Link da foto"
                  exemplo="https://res.cloudinary.com/..."
                  opcional
                  valorInicial={valorInicialCampo("linkFoto")}
                  erro={erros.linkFoto}
                />
                <CampoTexto
                  id="elemento-link-video"
                  nome="linkVideo"
                  rotulo="Vídeo (YouTube)"
                  tipo="url"
                  exemplo="https://youtu.be/..."
                  opcional
                  valorInicial={valorInicialCampo("linkVideo")}
                  erro={erros.linkVideo}
                />
                <CampoAreaTexto
                  id="elemento-observacao"
                  nome="observacao"
                  rotulo="Observação"
                  opcional
                  valorInicial={valorInicialCampo("observacao")}
                  erro={erros.observacao}
                  ocupaLinhaInteira
                />
              </div>
            </fieldset>

            <fieldset className="pt-6 border-t border-linha">
              <legend className="float-left w-full mb-4 text-base font-semibold text-tinta">Desenho</legend>
              <div className="grid grid-cols-1 clear-left gap-4 sm:grid-cols-2">
                <CampoAreaTexto
                  id="desenho-descricao"
                  nome="desenho.descricao"
                  rotulo="Orientações de desenho"
                  exemplo="Descreva como o elemento deve ser representado no escritório."
                  opcional
                  valorInicial={valorInicialDesenho("descricao")}
                  erro={erros["desenho.descricao"]}
                  ocupaLinhaInteira
                />
                <CampoImagem
                  id="desenho-link-simbolo"
                  nome="desenho.linkSimbolo"
                  rotulo="Link do símbolo técnico"
                  exemplo="https://res.cloudinary.com/..."
                  opcional
                  valorInicial={valorInicialDesenho("linkSimbolo")}
                  erro={erros["desenho.linkSimbolo"]}
                />
                <CampoTexto
                  id="desenho-link-video"
                  nome="desenho.linkVideo"
                  rotulo="Vídeo (YouTube)"
                  tipo="url"
                  exemplo="https://youtu.be/..."
                  opcional
                  valorInicial={valorInicialDesenho("linkVideo")}
                  erro={erros["desenho.linkVideo"]}
                />
                <CampoAreaTexto
                  id="desenho-observacao"
                  nome="desenho.observacao"
                  rotulo="Observação"
                  opcional
                  valorInicial={valorInicialDesenho("observacao")}
                  erro={erros["desenho.observacao"]}
                  ocupaLinhaInteira
                />
              </div>
            </fieldset>
          </div>

          <RodapeFormulario estado={estado} enviando={enviando} />
        </form>
      )}
    </div>
  );
}
