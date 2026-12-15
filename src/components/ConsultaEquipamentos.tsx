"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CabecalhoDetalhe } from "@/components/CabecalhoDetalhe";
import { ConsultaReferencia } from "@/components/ConsultaReferencia";
import { ListaPassos } from "@/components/ListaPassos";
import { Observacao } from "@/components/Observacao";
import { SecaoDetalhe } from "@/components/SecaoDetalhe";
import type { CategoriaEquipamentoConsulta } from "@/lib/consulta";
import { PARAMETRO_EQUIPAMENTO, PARAMETRO_ITEM, trocarParametrosEndereco } from "@/lib/enderecoConsulta";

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

// O equipamento escolhido vem do endereço (?equipamento=...), que só é conhecido no pedido.
export function ConsultaEquipamentos(propriedades: { categorias: CategoriaEquipamentoConsulta[] }) {
  return (
    <Suspense fallback={<p className="text-sm text-suave">Carregando…</p>}>
      <ConsultaEquipamentosDoEndereco {...propriedades} />
    </Suspense>
  );
}

// Recebe só categorias com equipamento e equipamentos com procedimento (listarEquipamentosConsulta),
// por isso sempre há uma categoria e um equipamento para mostrar.
function ConsultaEquipamentosDoEndereco({ categorias }: { categorias: CategoriaEquipamentoConsulta[] }) {
  const slugNoEndereco = useSearchParams().get(PARAMETRO_EQUIPAMENTO);
  // A categoria é a do equipamento do endereço; sem ele (ou com um que não existe), a primeira.
  const categoriaAtiva =
    categorias.find((categoria) => categoria.equipamentos.some((equipamento) => equipamento.slug === slugNoEndereco)) ??
    categorias[0];
  const equipamentoAtivo =
    categoriaAtiva.equipamentos.find((equipamento) => equipamento.slug === slugNoEndereco) ??
    categoriaAtiva.equipamentos[0];

  // Categoria e equipamento funcionam como filtros: trocam o endereço sem entrar no histórico. O procedimento
  // aberto é de outro equipamento, por isso sai do endereço.
  const escolherEquipamento = (slug: string) => {
    trocarParametrosEndereco((parametros) => {
      parametros.set(PARAMETRO_EQUIPAMENTO, slug);
      parametros.delete(PARAMETRO_ITEM);
    }, "replace");
  };

  // Tocar na categoria que já está aberta não muda o equipamento escolhido.
  const escolherCategoria = (id: number) => {
    const categoria = categorias.find((opcao) => opcao.id === id);
    if (categoria && categoria.id !== categoriaAtiva.id) escolherEquipamento(categoria.equipamentos[0].slug);
  };

  const escolherEquipamentoPorId = (id: number) => {
    const equipamento = categoriaAtiva.equipamentos.find((opcao) => opcao.id === id);
    if (equipamento) escolherEquipamento(equipamento.slug);
  };

  return (
    <div className="flex flex-col gap-5">
      <GrupoOpcoes
        idRotulo="rotulo-categorias-equipamento"
        rotulo="Categoria"
        opcoes={categorias}
        idSelecionado={categoriaAtiva.id}
        aoSelecionar={escolherCategoria}
      />

      <GrupoOpcoes
        idRotulo="rotulo-equipamentos"
        rotulo="Equipamento"
        opcoes={categoriaAtiva.equipamentos}
        idSelecionado={equipamentoAtivo.id}
        aoSelecionar={escolherEquipamentoPorId}
      />

      <ConsultaReferencia
        key={equipamentoAtivo.id}
        idBusca="busca-procedimentos-equipamento"
        rotuloBusca="Buscar procedimento"
        exemploBusca="Ex.: NTRIP, base, rover"
        itens={equipamentoAtivo.procedimentos.map((procedimento) => ({
          identificador: procedimento.slug,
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
