"use client";

import { useState } from "react";
import { CabecalhoDetalhe } from "@/components/CabecalhoDetalhe";
import { ConsultaReferencia } from "@/components/ConsultaReferencia";
import { ListaPassos } from "@/components/ListaPassos";
import { Observacao } from "@/components/Observacao";
import { SecaoDetalhe } from "@/components/SecaoDetalhe";
import type { CategoriaEquipamentoConsulta } from "@/lib/consulta";

interface OpcaoGrupo {
  id: number;
  nome: string;
}

interface PropriedadesGrupoOpcoes {
  idRotulo: string;
  rotulo: string;
  opcoes: OpcaoGrupo[];
  idSelecionado: number;
  aoSelecionar: (id: number) => void;
}

function GrupoOpcoes({ idRotulo, rotulo, opcoes, idSelecionado, aoSelecionar }: PropriedadesGrupoOpcoes) {
  return (
    <div className="flex flex-col gap-1.5">
      <span id={idRotulo} className="text-sm font-semibold text-tinta">
        {rotulo}
      </span>
      <div
        role="group"
        aria-labelledby={idRotulo}
        className="flex pb-1 gap-2 overflow-x-auto snap-x snap-proximity md:flex-wrap md:overflow-visible"
      >
        {opcoes.map((opcao) => {
          const selecionada = opcao.id === idSelecionado;

          return (
            <button
              key={opcao.id}
              type="button"
              aria-pressed={selecionada}
              onClick={() => aoSelecionar(opcao.id)}
              className={`shrink-0 min-h-11 px-4 py-2 text-[15px] border rounded-md cursor-pointer snap-start transition-colors ${
                selecionada
                  ? "font-semibold text-marca bg-marca-clara border-marca"
                  : "font-medium text-texto bg-superficie border-linha-forte hover:text-tinta hover:bg-sutil"
              }`}
            >
              {opcao.nome}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Recebe só categorias com equipamento e equipamentos com procedimento (listarEquipamentosConsulta),
// por isso sempre há uma categoria e um equipamento para mostrar.
export function ConsultaEquipamentos({ categorias }: { categorias: CategoriaEquipamentoConsulta[] }) {
  const [categoriaSelecionadaId, definirCategoriaSelecionadaId] = useState(categorias[0].id);
  const [equipamentoSelecionadoId, definirEquipamentoSelecionadoId] = useState<number | null>(null);

  const categoriaAtiva =
    categorias.find((categoria) => categoria.id === categoriaSelecionadaId) ?? categorias[0];
  // Ao trocar de categoria, o equipamento anterior não pertence à nova e cai no primeiro dela.
  const equipamentoAtivo =
    categoriaAtiva.equipamentos.find((equipamento) => equipamento.id === equipamentoSelecionadoId) ??
    categoriaAtiva.equipamentos[0];

  return (
    <div className="flex flex-col gap-5">
      <GrupoOpcoes
        idRotulo="rotulo-categorias-equipamento"
        rotulo="Categoria"
        opcoes={categorias}
        idSelecionado={categoriaAtiva.id}
        aoSelecionar={definirCategoriaSelecionadaId}
      />

      <GrupoOpcoes
        idRotulo="rotulo-equipamentos"
        rotulo="Equipamento"
        opcoes={categoriaAtiva.equipamentos}
        idSelecionado={equipamentoAtivo.id}
        aoSelecionar={definirEquipamentoSelecionadoId}
      />

      <ConsultaReferencia
        key={equipamentoAtivo.id}
        idBusca="busca-procedimentos-equipamento"
        rotuloBusca="Buscar procedimento"
        exemploBusca="Ex.: NTRIP, base, rover"
        itens={equipamentoAtivo.procedimentos.map((procedimento) => ({
          identificador: String(procedimento.id),
          nome: procedimento.titulo,
          textoBusca: `${procedimento.titulo} ${procedimento.descricao}`,
          detalhe: (
            <>
              <CabecalhoDetalhe
                titulo={procedimento.titulo}
                resumo={procedimento.descricao}
                metadados={[
                  { rotulo: "Equipamento", valor: equipamentoAtivo.nome },
                  ...(procedimento.software ? [{ rotulo: "Software", valor: procedimento.software }] : []),
                  ...(procedimento.versaoSoftware
                    ? [{ rotulo: "Versão do software", valor: procedimento.versaoSoftware }]
                    : []),
                ]}
              />
              <SecaoDetalhe titulo="Passo a passo">
                <ListaPassos passos={procedimento.passos} />
              </SecaoDetalhe>
              {procedimento.observacao && <Observacao>{procedimento.observacao}</Observacao>}
            </>
          ),
        }))}
      />
    </div>
  );
}
