"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { CampoBusca } from "@/components/CampoBusca";
import { Codigo } from "@/components/Codigo";
import { EstadoVazio } from "@/components/EstadoVazio";
import { IconeSetaDireita } from "@/components/Icones";
import type { ResultadoBusca } from "@/lib/buscaGeral";
import { PARAMETRO_TERMO, trocarParametrosEndereco } from "@/lib/enderecoConsulta";
import { normalizarTexto } from "@/lib/normalizarTexto";

interface PropriedadesBuscaGeral {
  resultados: ResultadoBusca[];
}

// O termo vem do endereço (?termo=...), que só é conhecido no pedido: até lá aparece "Carregando…".
export function BuscaGeral(propriedades: PropriedadesBuscaGeral) {
  return (
    <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
      <BuscaGeralDoEndereco {...propriedades} />
    </Suspense>
  );
}

function BuscaGeralDoEndereco({ resultados }: PropriedadesBuscaGeral) {
  const [termo, definirTermo] = useState(useSearchParams().get(PARAMETRO_TERMO) ?? "");
  const resultadosNormalizados = useMemo(
    () => resultados.map((resultado) => ({ resultado, texto: normalizarTexto(resultado.textoBusca) })),
    [resultados]
  );

  // O termo vai para o endereço sem entrar no histórico: ao voltar de um resultado, a busca está como foi deixada.
  const alterarTermo = (valor: string) => {
    definirTermo(valor);
    trocarParametrosEndereco((parametros) => {
      if (valor.trim()) parametros.set(PARAMETRO_TERMO, valor);
      else parametros.delete(PARAMETRO_TERMO);
    }, "replace");
  };

  // Cada palavra digitada precisa aparecer, em qualquer ordem: "concreto poste" acha "Poste de Concreto".
  const palavras = normalizarTexto(termo).split(/\s+/).filter(Boolean);
  const encontrados = resultadosNormalizados
    .filter(({ texto }) => palavras.every((palavra) => texto.includes(palavra)))
    .map(({ resultado }) => resultado);
  const secoes = new Map<string, ResultadoBusca[]>();
  for (const resultado of encontrados) {
    secoes.set(resultado.secao, [...(secoes.get(resultado.secao) ?? []), resultado]);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <CampoBusca
          id="busca-geral"
          rotulo="Buscar em todo o SPT"
          exemplo="Ex.: poste, NTRIP, superfície, IPPUC"
          valor={termo}
          aoAlterar={alterarTermo}
          focoAutomatico
        />
        {palavras.length > 0 && (
          <p aria-live="polite" className="mt-2 text-[13px] text-suave">
            {encontrados.length === 1 ? "1 resultado" : `${encontrados.length} resultados`}
          </p>
        )}
      </div>

      {palavras.length === 0 ? (
        <p className="text-[15px] text-suave">
          Procure por código, nome, equipamento, comando, contrato ou atividade, em todas as seções de uma vez.
        </p>
      ) : encontrados.length === 0 ? (
        <EstadoVazio mensagem={`Nenhum resultado para “${termo.trim()}”.`} />
      ) : (
        [...secoes].map(([secao, itens]) => (
          <section key={secao} className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-tinta">
              {secao} <span className="font-normal text-suave">({itens.length})</span>
            </h2>
            <ul
              aria-label={secao}
              className="overflow-hidden bg-superficie border border-linha rounded-lg divide-y divide-linha"
            >
              {itens.map((resultado) => (
                <li key={resultado.chave}>
                  <Link
                    href={resultado.caminho}
                    className="flex items-center w-full min-h-13 px-3.5 py-2.5 gap-3 text-tinta transition-colors hover:bg-sutil"
                  >
                    {resultado.etiqueta && <Codigo emColuna>{resultado.etiqueta}</Codigo>}
                    <span className="flex-1 min-w-0 line-clamp-3 text-[15px]/snug">{resultado.nome}</span>
                    <span className="flex shrink-0 items-center gap-1 text-[13px] text-suave">
                      {resultado.complemento}
                      <IconeSetaDireita className="size-4" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
