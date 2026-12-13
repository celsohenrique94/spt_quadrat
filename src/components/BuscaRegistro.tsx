"use client";

import { useState } from "react";
import { CampoBusca } from "@/components/CampoBusca";
import { Etiqueta } from "@/components/Etiqueta";
import { normalizarTexto } from "@/lib/normalizarTexto";

export interface RegistroBuscavel {
  id: string;
  etiqueta?: string;
  nome: string;
  // Também entra na busca, sem aparecer na lista (ex.: o rótulo do tutorial).
  outrosTermos?: string;
}

interface PropriedadesBuscaRegistro {
  id: string;
  rotulo: string;
  exemplo: string;
  registros: RegistroBuscavel[];
  idSelecionado: string;
  aoSelecionar: (id: string) => void;
  erro?: string;
}

// Escolha do registro no Editar quando a lista é grande: busca sem acento pela etiqueta ou pelo nome.
export function BuscaRegistro({
  id,
  rotulo,
  exemplo,
  registros,
  idSelecionado,
  aoSelecionar,
  erro,
}: PropriedadesBuscaRegistro) {
  const [termoBusca, definirTermoBusca] = useState("");

  const termoNormalizado = normalizarTexto(termoBusca);
  const registrosFiltrados = registros.filter((registro) =>
    normalizarTexto(`${registro.etiqueta ?? ""} ${registro.nome} ${registro.outrosTermos ?? ""}`).includes(termoNormalizado),
  );

  return (
    <div className="flex flex-col gap-2">
      <CampoBusca id={id} rotulo={rotulo} exemplo={exemplo} valor={termoBusca} aoAlterar={definirTermoBusca} />
      <p aria-live="polite" className="text-[13px] text-suave">
        {registrosFiltrados.length === 1 ? "1 resultado" : `${registrosFiltrados.length} resultados`}
      </p>

      {registrosFiltrados.length > 0 && (
        <ul
          aria-label="Resultados"
          className="max-h-72 overflow-y-auto border border-linha rounded-lg divide-y divide-linha"
        >
          {registrosFiltrados.map((registro) => {
            const selecionado = registro.id === idSelecionado;
            return (
              <li key={registro.id}>
                <button
                  type="button"
                  aria-current={selecionado ? "true" : undefined}
                  onClick={() => aoSelecionar(registro.id)}
                  className={`flex items-center w-full min-h-12 px-3.5 py-2 gap-3 text-left cursor-pointer transition-colors ${
                    selecionado
                      ? "bg-marca-clara shadow-[inset_2px_0_0_var(--color-marca)]"
                      : "bg-superficie hover:bg-sutil"
                  }`}
                >
                  {registro.etiqueta && <Etiqueta>{registro.etiqueta}</Etiqueta>}
                  <span
                    className={`flex-1 min-w-0 truncate text-[15px] ${selecionado ? "font-semibold text-marca" : "text-tinta"}`}
                  >
                    {registro.nome}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {erro && <p className="text-sm text-erro">{erro}</p>}
    </div>
  );
}
