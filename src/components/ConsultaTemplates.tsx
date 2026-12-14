"use client";

import { useState } from "react";
import { CampoBusca } from "@/components/CampoBusca";
import { EstadoVazio } from "@/components/EstadoVazio";
import { Etiqueta } from "@/components/Etiqueta";
import type { TemplateConsulta } from "@/lib/consulta";
import { normalizarTexto } from "@/lib/normalizarTexto";

const CLASSES_CAMPO_SELECAO =
  "w-full h-11 px-3 text-base text-tinta bg-superficie border border-linha-forte rounded-md focus:border-marca focus:outline-2 focus:-outline-offset-1 focus:outline-marca";

// No celular a tabela vira cartões e cada célula mostra o rótulo da coluna (data-rotulo).
const CLASSES_CELULA_ROTULADA =
  "px-4 py-3.5 align-top max-sm:flex max-sm:p-0 max-sm:gap-2 max-sm:before:content-[attr(data-rotulo)] max-sm:before:w-20 max-sm:before:shrink-0 max-sm:before:text-[13px] max-sm:before:text-suave";

export function ConsultaTemplates({ templates }: { templates: TemplateConsulta[] }) {
  const [termoBusca, definirTermoBusca] = useState("");
  const [contratoSelecionado, definirContratoSelecionado] = useState("");
  const [tipoSelecionado, definirTipoSelecionado] = useState("");

  const contratosDisponiveis = Array.from(
    new Set(templates.map((item) => item.contrato.nome))
  );
  const tiposDisponiveis = Array.from(
    new Set(templates.map((item) => item.tipoArquivo.nome))
  );

  const termoNormalizado = normalizarTexto(termoBusca);
  const templatesFiltrados = templates.filter((item) => {
    const correspondeContrato =
      !contratoSelecionado || item.contrato.nome === contratoSelecionado;
    const correspondeTipo =
      !tipoSelecionado || item.tipoArquivo.nome === tipoSelecionado;
    const correspondeBusca = normalizarTexto(
      `${item.titulo} ${item.atividade.nome} ${item.descricao}`
    ).includes(termoNormalizado);

    return correspondeContrato && correspondeTipo && correspondeBusca;
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <CampoBusca
          id="busca-templates"
          rotulo="Buscar material"
          exemplo="Ex.: cadastral, carimbo, perfis"
          valor={termoBusca}
          aoAlterar={definirTermoBusca}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="filtro-contrato-templates" className="text-sm font-semibold text-tinta">
            Contrato
          </label>
          <select
            id="filtro-contrato-templates"
            value={contratoSelecionado}
            onChange={(evento) => definirContratoSelecionado(evento.target.value)}
            className={CLASSES_CAMPO_SELECAO}
          >
            <option value="">Todos os contratos</option>
            {contratosDisponiveis.map((contrato) => (
              <option key={contrato} value={contrato}>
                {contrato}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="filtro-tipo-templates" className="text-sm font-semibold text-tinta">
            Tipo de arquivo
          </label>
          <select
            id="filtro-tipo-templates"
            value={tipoSelecionado}
            onChange={(evento) => definirTipoSelecionado(evento.target.value)}
            className={CLASSES_CAMPO_SELECAO}
          >
            <option value="">Todos os tipos</option>
            {tiposDisponiveis.map((tipo) => (
              <option key={tipo} value={tipo}>
                {tipo}
              </option>
            ))}
          </select>
        </div>
      </div>

      {templatesFiltrados.length === 0 ? (
        <EstadoVazio mensagem="Nenhum material encontrado com esses filtros." />
      ) : (
        <div className="flex flex-col gap-2">
          <p aria-live="polite" className="text-[13px] text-suave">
            {templatesFiltrados.length === 1
              ? "1 material"
              : `${templatesFiltrados.length} materiais`}
          </p>

          <div className="overflow-hidden border border-linha rounded-lg">
            <table className="w-full border-collapse">
              <thead className="max-sm:hidden">
                <tr className="text-[13px] font-semibold text-left text-suave bg-sutil border-b border-linha">
                  <th className="px-4 py-2.5">Material</th>
                  <th className="px-4 py-2.5">Contrato</th>
                  <th className="px-4 py-2.5">Atividade</th>
                  <th className="px-4 py-2.5">Versão</th>
                  <th className="px-4 py-2.5">
                    <span className="sr-only">Ação</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {templatesFiltrados.map((template) => (
                  <tr
                    key={template.id}
                    className="border-b border-linha last:border-b-0 max-sm:grid max-sm:px-4 max-sm:py-3 max-sm:gap-1"
                  >
                    <td className="px-4 py-3.5 align-top max-sm:p-0">
                      <span className="block font-semibold text-tinta">{template.titulo}</span>
                      <span className="block mt-0.5 text-sm text-suave">{template.descricao}</span>
                      {template.observacao && (
                        <span className="block mt-1 text-sm text-suave">
                          <strong className="font-semibold text-texto">Observação:</strong>{" "}
                          {template.observacao}
                        </span>
                      )}
                    </td>
                    <td data-rotulo="Contrato" className={CLASSES_CELULA_ROTULADA}>
                      {template.contrato.nome}
                    </td>
                    <td data-rotulo="Atividade" className={CLASSES_CELULA_ROTULADA}>
                      {template.atividade.nome}
                    </td>
                    <td data-rotulo="Versão" className={CLASSES_CELULA_ROTULADA}>
                      <Etiqueta>
                        {template.tipoArquivo.nome} {template.versao}
                      </Etiqueta>
                    </td>
                    <td className="px-4 py-3.5 text-right align-top max-sm:p-0 max-sm:pt-2 max-sm:text-left">
                      <a
                        href={template.linkDownload}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center min-h-10 px-4 py-2 text-sm font-semibold text-tinta whitespace-nowrap bg-superficie border border-linha-forte rounded-md transition-colors hover:bg-sutil"
                      >
                        Abrir
                      </a>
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
