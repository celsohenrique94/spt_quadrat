"use client";

import { useState } from "react";
import { CampoTexto } from "@/components/CampoFormulario";
import { CampoImagem } from "@/components/CampoImagem";
import { nomeCampoPasso, passoEmBranco, type PassoFormulario } from "@/lib/passosFormulario";

const CLASSES_BOTAO_PASSO =
  "inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold whitespace-nowrap border rounded-md cursor-pointer transition-colors";

export const CLASSES_BOTAO_REMOVER = `${CLASSES_BOTAO_PASSO} text-erro bg-superficie border-erro/40 hover:bg-erro/10 hover:border-erro`;

export const CLASSES_BOTAO_ADICIONAR = `${CLASSES_BOTAO_PASSO} text-marca bg-marca-clara border-marca-borda hover:border-marca`;

interface PropriedadesEditorPassos {
  idPrefixo: string;
  passosIniciais: PassoFormulario[];
  erros: Record<string, string>;
}

// Passo a passo do admin: cada passo tem descrição (obrigatória), foto e vídeo.
// Só dá para adicionar e remover passos; a ordem não muda.
export function EditorPassos({ idPrefixo, passosIniciais, erros }: PropriedadesEditorPassos) {
  const [passos, definirPassos] = useState(passosIniciais);
  // Sempre cresce: um passo novo nunca reaproveita a chave (nem os erros) de um passo removido.
  const [proximaChave, definirProximaChave] = useState(
    () => Math.max(-1, ...passosIniciais.map((passo) => Number(passo.chave))) + 1,
  );

  function adicionarPasso() {
    definirPassos([...passos, passoEmBranco(String(proximaChave))]);
    definirProximaChave(proximaChave + 1);
  }

  function removerPasso(chave: string) {
    definirPassos(passos.filter((passo) => passo.chave !== chave));
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-semibold text-tinta">Passo a passo</legend>

      {passos.map((passo, posicao) => {
        const idPasso = `${idPrefixo}-passo-${passo.chave}`;
        const numero = posicao + 1;
        return (
          <div
            key={passo.chave}
            className="grid grid-cols-1 items-start p-4 gap-3 bg-sutil border border-linha rounded-md md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
          >
            <div className="md:col-span-3">
              <CampoTexto
                id={`${idPasso}-descricao`}
                nome={nomeCampoPasso(passo.chave, "descricao")}
                rotulo={`Passo ${numero}`}
                exemplo="Descreva o que fazer neste passo."
                valorInicial={passo.descricao}
                erro={erros[nomeCampoPasso(passo.chave, "descricao")]}
              />
            </div>
            <CampoImagem
              id={`${idPasso}-link-foto`}
              nome={nomeCampoPasso(passo.chave, "linkFoto")}
              rotulo="Link da foto"
              exemplo="https://res.cloudinary.com/..."
              opcional
              valorInicial={passo.linkFoto}
              erro={erros[nomeCampoPasso(passo.chave, "linkFoto")]}
            />
            <CampoTexto
              id={`${idPasso}-link-video`}
              nome={nomeCampoPasso(passo.chave, "linkVideo")}
              rotulo="Vídeo (YouTube)"
              tipo="url"
              exemplo="https://youtu.be/..."
              opcional
              valorInicial={passo.linkVideo}
              erro={erros[nomeCampoPasso(passo.chave, "linkVideo")]}
            />
            {/* No computador, desce a altura do rótulo dos campos (20px + 6px) para ficar na linha deles. */}
            <button
              type="button"
              aria-label={`Remover passo ${numero}`}
              onClick={() => removerPasso(passo.chave)}
              // Mesma altura dos campos ao lado, para ficar alinhado com eles.
              className={`h-11.5 md:mt-6.5 ${CLASSES_BOTAO_REMOVER}`}
            >
              Remover
            </button>
          </div>
        );
      })}

      <button type="button" onClick={adicionarPasso} className={`self-start ${CLASSES_BOTAO_ADICIONAR}`}>
        + Adicionar passo
      </button>

      {erros.passos && <p className="text-sm text-erro">{erros.passos}</p>}
    </fieldset>
  );
}
