"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useRef, useState, type ReactNode } from "react";
import { CampoBusca } from "@/components/CampoBusca";
import { EstadoVazio } from "@/components/EstadoVazio";
import { IconeSetaDireita, IconeSetaEsquerda } from "@/components/Icones";
import { PARAMETRO_ITEM, trocarParametrosEndereco } from "@/lib/enderecoConsulta";
import { normalizarTexto } from "@/lib/normalizarTexto";

export interface ItemReferencia {
  // O slug do item: vai no endereço (?item=...), para o link abrir direto nele.
  identificador: string;
  etiqueta?: ReactNode;
  nome: string;
  complemento?: string;
  textoBusca: string;
  detalhe: ReactNode;
}

interface PropriedadesConsultaReferencia {
  idBusca: string;
  rotuloBusca: string;
  exemploBusca: string;
  itens: ItemReferencia[];
}

// O item aberto vem do endereço, que só é conhecido no pedido: até lá aparece "Carregando…".
export function ConsultaReferencia(propriedades: PropriedadesConsultaReferencia) {
  return (
    <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
      <ConsultaReferenciaDoEndereco {...propriedades} />
    </Suspense>
  );
}

function ConsultaReferenciaDoEndereco({
  idBusca,
  rotuloBusca,
  exemploBusca,
  itens,
}: PropriedadesConsultaReferencia) {
  const [termoBusca, definirTermoBusca] = useState("");
  const identificadorNoEndereco = useSearchParams().get(PARAMETRO_ITEM);
  // Se o detalhe foi aberto por esta lista, "Voltar à lista" volta no histórico. Se veio por um link, não há
  // para onde voltar dentro da página: só tira o item do endereço.
  const detalheAbertoPelaLista = useRef(false);

  const termoNormalizado = normalizarTexto(termoBusca);
  const itensFiltrados = itens.filter((item) =>
    normalizarTexto(item.textoBusca).includes(termoNormalizado)
  );
  const itemAtivo =
    itensFiltrados.find((item) => item.identificador === identificadorNoEndereco) ?? itensFiltrados[0];
  // No celular a lista e o detalhe ocupam telas separadas: o detalhe abre quando o endereço tem um item.
  // A partir de md ficam lado a lado, e sem item no endereço o primeiro da lista aparece.
  const detalheAbertoNoCelular = itemAtivo?.identificador === identificadorNoEndereco;

  // No celular, abrir um item é como abrir uma tela nova: entra no histórico, e o Voltar do aparelho retorna à
  // lista. No computador só troca o endereço, para o Voltar sair da página sem passar por cada item visto.
  const selecionarItem = (identificador: string) => {
    const noCelular = window.matchMedia("(max-width: 767px)").matches;
    detalheAbertoPelaLista.current = noCelular;
    trocarParametrosEndereco((parametros) => parametros.set(PARAMETRO_ITEM, identificador), noCelular ? "push" : "replace");

    if (noCelular) {
      window.scrollTo({ top: 0 });
    }
  };

  const voltarALista = () => {
    if (detalheAbertoPelaLista.current) {
      detalheAbertoPelaLista.current = false;
      window.history.back();
      return;
    }
    trocarParametrosEndereco((parametros) => parametros.delete(PARAMETRO_ITEM), "replace");
  };

  const ocultarNoCelularSe = (condicao: boolean) => (condicao ? "max-md:hidden" : "");

  return (
    <div className="flex flex-col gap-5">
      {/* No celular a busca e o contador ficam grudados embaixo do topo enquanto a lista rola. O -my-3 com
          py-3 dá a faixa de fundo que cobre a lista passando por baixo, sem mudar a posição inicial. */}
      <div
        className={`max-md:sticky max-md:top-15 max-md:z-10 max-md:-my-3 max-md:py-3 bg-fundo ${ocultarNoCelularSe(detalheAbertoNoCelular)}`}
      >
        <CampoBusca
          id={idBusca}
          rotulo={rotuloBusca}
          exemplo={exemploBusca}
          valor={termoBusca}
          aoAlterar={definirTermoBusca}
        />
        <p aria-live="polite" className="mt-2 text-[13px] text-suave">
          {itensFiltrados.length === 1
            ? "1 resultado"
            : `${itensFiltrados.length} resultados`}
        </p>
      </div>

      {itemAtivo ? (
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[280px_minmax(0,1fr)]">
          <ul
            aria-label="Resultados"
            className={`overflow-hidden border border-linha rounded-lg divide-y divide-linha md:sticky md:top-20 md:max-h-[calc(100dvh-6rem)] md:overflow-y-auto ${ocultarNoCelularSe(detalheAbertoNoCelular)}`}
          >
            {itensFiltrados.map((item) => {
              const selecionado = item.identificador === itemAtivo.identificador;

              return (
                <li key={item.identificador}>
                  <button
                    type="button"
                    aria-current={selecionado ? "true" : undefined}
                    onClick={() => selecionarItem(item.identificador)}
                    // Só a partir de md o item escolhido fica marcado: no celular a lista aparece sozinha, sem item aberto.
                    className={`flex items-center w-full min-h-13 px-3.5 py-2.5 gap-3 text-left text-tinta bg-superficie cursor-pointer transition-colors ${
                      selecionado ? "max-md:hover:bg-sutil md:text-white md:bg-selecao" : "hover:bg-sutil"
                    }`}
                  >
                    {item.etiqueta}
                    <span
                      className={`flex-1 min-w-0 line-clamp-3 text-[15px]/snug ${selecionado ? "md:font-semibold" : ""}`}
                    >
                      {item.nome}
                    </span>
                    <span
                      className={`flex shrink-0 items-center gap-1 text-[13px] text-suave ${selecionado ? "md:text-white" : ""}`}
                    >
                      {item.complemento}
                      <IconeSetaDireita className="size-4 md:hidden" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <article
            className={`flex flex-col gap-6 ${ocultarNoCelularSe(!detalheAbertoNoCelular)}`}
          >
            <button
              type="button"
              onClick={voltarALista}
              className="inline-flex items-center self-start min-h-11 -m-2 px-2 gap-1.5 text-sm font-semibold text-marca rounded-md cursor-pointer md:hidden"
            >
              <IconeSetaEsquerda />
              Voltar à lista
            </button>
            {itemAtivo.detalhe}
          </article>
        </div>
      ) : (
        <EstadoVazio mensagem={`Nenhum resultado para “${termoBusca.trim()}”.`}>
          <button
            type="button"
            onClick={() => definirTermoBusca("")}
            className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-tinta bg-superficie border border-linha-forte rounded-md cursor-pointer transition-colors hover:bg-sutil"
          >
            Limpar busca
          </button>
        </EstadoVazio>
      )}
    </div>
  );
}
