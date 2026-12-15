"use client";

import { useState, type ReactNode } from "react";
import { CampoBusca } from "@/components/CampoBusca";
import { EstadoVazio } from "@/components/EstadoVazio";
import { IconeSetaDireita, IconeSetaEsquerda } from "@/components/Icones";
import { normalizarTexto } from "@/lib/normalizarTexto";

export interface ItemReferencia {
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

export function ConsultaReferencia({
  idBusca,
  rotuloBusca,
  exemploBusca,
  itens,
}: PropriedadesConsultaReferencia) {
  const [termoBusca, definirTermoBusca] = useState("");
  const [identificadorSelecionado, definirIdentificadorSelecionado] = useState(
    itens[0].identificador
  );
  // No celular a lista e o detalhe ocupam telas separadas; a partir de md ficam lado a lado.
  const [detalheAbertoNoCelular, definirDetalheAbertoNoCelular] = useState(false);

  const termoNormalizado = normalizarTexto(termoBusca);
  const itensFiltrados = itens.filter((item) =>
    normalizarTexto(item.textoBusca).includes(termoNormalizado)
  );
  const itemAtivo =
    itensFiltrados.find((item) => item.identificador === identificadorSelecionado) ??
    itensFiltrados[0];

  const alterarBusca = (valor: string) => {
    definirTermoBusca(valor);
    definirDetalheAbertoNoCelular(false);
  };

  const selecionarItem = (identificador: string) => {
    definirIdentificadorSelecionado(identificador);
    definirDetalheAbertoNoCelular(true);

    if (window.matchMedia("(max-width: 767px)").matches) {
      window.scrollTo({ top: 0 });
    }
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
          aoAlterar={alterarBusca}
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
                    className={`flex items-center w-full min-h-13 px-3.5 py-2.5 gap-3 text-left cursor-pointer transition-colors ${
                      selecionado
                        ? "bg-marca-clara shadow-[inset_2px_0_0_var(--color-marca)]"
                        : "bg-superficie hover:bg-sutil"
                    }`}
                  >
                    {item.etiqueta}
                    <span
                      className={`flex-1 min-w-0 truncate text-[15px] ${
                        selecionado ? "font-semibold text-marca" : "text-tinta"
                      }`}
                    >
                      {item.nome}
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-[13px] text-suave">
                      {item.complemento}
                      <IconeSetaDireita className="size-4 md:hidden" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <article
            className={`flex flex-col p-5 gap-6 bg-superficie border border-linha rounded-lg sm:p-8 ${ocultarNoCelularSe(!detalheAbertoNoCelular)}`}
          >
            <button
              type="button"
              onClick={() => definirDetalheAbertoNoCelular(false)}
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
            onClick={() => alterarBusca("")}
            className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-tinta bg-superficie border border-linha-forte rounded-md cursor-pointer transition-colors hover:bg-sutil"
          >
            Limpar busca
          </button>
        </EstadoVazio>
      )}
    </div>
  );
}
