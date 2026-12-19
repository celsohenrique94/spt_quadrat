"use client";

import Link from "next/link";
import { useState } from "react";
import { EstadoVazio } from "@/components/EstadoVazio";
import { Etiqueta } from "@/components/Etiqueta";
import type { SituacaoOrdemServico } from "@/generated/prisma/client";
import { limparCpfCnpj } from "@/lib/cpfCnpj";
import type { OrdemServicoResumo } from "@/lib/leiturasOrdensServico";
import { formatarCpfCnpj, formatarData, lerDataIso, ROTULOS_SITUACAO } from "@/lib/ordensServico";

const CLASSES_FILTRO =
  "w-full h-11 px-3 text-base text-tinta bg-superficie border border-linha-forte rounded-md placeholder:text-suave focus:border-marca focus:outline-2 focus:-outline-offset-1 focus:outline-marca";

// Sem largura para as seis colunas, a tabela vira cartões e cada célula mostra o rótulo da coluna (data-rotulo).
// Vale a largura da lista, e não a da tela, porque o menu lateral ocupa parte dela.
const CLASSES_CELULA_ROTULADA =
  "px-4 py-3.5 align-top @max-4xl:flex @max-4xl:p-0 @max-4xl:gap-2 @max-4xl:before:content-[attr(data-rotulo)] @max-4xl:before:w-20 @max-4xl:before:shrink-0 @max-4xl:before:text-[13px] @max-4xl:before:text-suave";

export function ListaOrdensServico({ ordens }: { ordens: OrdemServicoResumo[] }) {
  const [numeroBuscado, definirNumeroBuscado] = useState("");
  const [cpfCnpjBuscado, definirCpfCnpjBuscado] = useState("");
  const [situacaoSelecionada, definirSituacaoSelecionada] = useState("");

  if (ordens.length === 0) return <EstadoVazio mensagem="Nenhuma OS registrada ainda." />;

  const numero = numeroBuscado.replace(/\D/g, "");
  const cpfCnpj = limparCpfCnpj(cpfCnpjBuscado);
  const ordensFiltradas = ordens.filter(
    (ordem) =>
      String(ordem.numero).includes(numero) &&
      ordem.cliente.cpfCnpj.includes(cpfCnpj) &&
      (!situacaoSelecionada || ordem.situacao === situacaoSelecionada),
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filtro-numero-os" className="text-sm font-semibold text-tinta">
            Número da OS
          </label>
          <input
            id="filtro-numero-os"
            type="search"
            inputMode="numeric"
            value={numeroBuscado}
            onChange={(evento) => definirNumeroBuscado(evento.target.value)}
            placeholder="Ex.: 37"
            autoComplete="off"
            className={CLASSES_FILTRO}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filtro-cpf-cnpj-os" className="text-sm font-semibold text-tinta">
            CPF ou CNPJ do cliente
          </label>
          <input
            id="filtro-cpf-cnpj-os"
            type="search"
            value={cpfCnpjBuscado}
            onChange={(evento) => definirCpfCnpjBuscado(evento.target.value)}
            placeholder="Com ou sem pontuação"
            autoComplete="off"
            className={CLASSES_FILTRO}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filtro-situacao-os" className="text-sm font-semibold text-tinta">
            Situação
          </label>
          <select
            id="filtro-situacao-os"
            value={situacaoSelecionada}
            onChange={(evento) => definirSituacaoSelecionada(evento.target.value)}
            className={CLASSES_FILTRO}
          >
            <option value="">Todas as situações</option>
            {(Object.entries(ROTULOS_SITUACAO) as [SituacaoOrdemServico, string][]).map(([situacao, rotulo]) => (
              <option key={situacao} value={situacao}>
                {rotulo}
              </option>
            ))}
          </select>
        </div>
      </div>

      {ordensFiltradas.length === 0 ? (
        <EstadoVazio mensagem="Nenhuma OS encontrada com esses filtros." />
      ) : (
        <div className="flex flex-col gap-2">
          <p aria-live="polite" className="text-[13px] text-suave">
            {ordensFiltradas.length === 1 ? "1 OS" : `${ordensFiltradas.length} OS`}
          </p>

          <div className="@container overflow-hidden border border-linha rounded-lg">
            <table className="w-full border-collapse">
              <thead className="@max-4xl:hidden">
                <tr className="text-[13px] font-semibold text-left text-suave bg-sutil border-b border-linha">
                  <th className="px-4 py-2.5">Nº</th>
                  <th className="px-4 py-2.5">Cliente</th>
                  <th className="px-4 py-2.5">Tipo de serviço</th>
                  <th className="px-4 py-2.5">Início</th>
                  <th className="px-4 py-2.5">Situação</th>
                  <th className="px-4 py-2.5">
                    <span className="sr-only">Ação</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {ordensFiltradas.map((ordem) => (
                  <tr
                    key={ordem.numero}
                    className="border-b border-linha last:border-b-0 @max-4xl:grid @max-4xl:px-4 @max-4xl:py-3 @max-4xl:gap-1"
                  >
                    <td data-rotulo="Nº" className={`${CLASSES_CELULA_ROTULADA} font-semibold tabular-nums text-tinta`}>
                      {ordem.numero}
                    </td>
                    <td data-rotulo="Cliente" className={CLASSES_CELULA_ROTULADA}>
                      <span className="flex flex-col">
                        <span className="font-semibold text-tinta">{ordem.cliente.nome}</span>
                        <span className="text-sm tabular-nums text-suave">{formatarCpfCnpj(ordem.cliente.cpfCnpj)}</span>
                      </span>
                    </td>
                    <td data-rotulo="Tipo" className={CLASSES_CELULA_ROTULADA}>
                      {ordem.tipoServico}
                    </td>
                    <td data-rotulo="Início" className={`${CLASSES_CELULA_ROTULADA} tabular-nums`}>
                      {formatarData(lerDataIso(ordem.dataInicio))}
                    </td>
                    <td data-rotulo="Situação" className={CLASSES_CELULA_ROTULADA}>
                      <Etiqueta>{ROTULOS_SITUACAO[ordem.situacao]}</Etiqueta>
                    </td>
                    <td className="px-4 py-3.5 text-right align-top @max-4xl:p-0 @max-4xl:pt-2 @max-4xl:text-left">
                      <Link
                        href={`/admin/ordens-servico/${ordem.numero}`}
                        aria-label={`Abrir a OS nº ${ordem.numero}`}
                        className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-sobre-marca whitespace-nowrap bg-marca border border-marca rounded-md transition-colors hover:bg-marca-forte"
                      >
                        Abrir
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
