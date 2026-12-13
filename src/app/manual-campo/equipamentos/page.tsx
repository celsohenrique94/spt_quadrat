"use client";

import { useState } from "react";
import { CabecalhoDetalhe } from "@/components/CabecalhoDetalhe";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { ConsultaReferencia } from "@/components/ConsultaReferencia";
import { EstadoVazio } from "@/components/EstadoVazio";
import { ListaPassos, type Passo } from "@/components/ListaPassos";
import { Observacao } from "@/components/Observacao";
import { SecaoDetalhe } from "@/components/SecaoDetalhe";

// Mesmo formato que o banco vai devolver: categoria → equipamentos → procedimentos.
interface ProcedimentoEquipamentoExemplo {
  id: number;
  titulo: string;
  slug: string;
  descricao: string;
  software: string | null;
  versaoSoftware: string | null;
  passos: Passo[];
  observacao: string | null;
}

interface EquipamentoExemplo {
  id: number;
  nome: string;
  procedimentos: ProcedimentoEquipamentoExemplo[];
}

interface CategoriaEquipamentoExemplo {
  id: number;
  nome: string;
  equipamentos: EquipamentoExemplo[];
}

// Tudo em ordem alfabética, como o banco vai devolver.
const CATEGORIAS_EXEMPLO: CategoriaEquipamentoExemplo[] = [
  {
    id: 2,
    nome: "Estação Total",
    equipamentos: [
      {
        id: 3,
        nome: "Estação Total (exemplo)",
        procedimentos: [
          {
            id: 4,
            titulo: "Estacionamento e Orientação",
            slug: "estacionamento-e-orientacao",
            descricao:
              "Estacionamento, nivelamento, orientação de ré e preparação para levantamento e locação.",
            software: "Software embarcado",
            versaoSoftware: null,
            passos: [
              {
                descricao:
                  "Estacionar o tripé, centrar no prumo óptico/laser e nivelar os níveis esférico e tubular.",
                linkFoto: null,
                linkVideo: null,
              },
              {
                descricao:
                  "Informar coordenadas da estação ocupada, altura do instrumento e ponto de ré.",
                linkFoto: null,
                linkVideo: null,
              },
              {
                descricao:
                  "Conferir o erro de fechamento angular e linear antes de coletar os pontos.",
                linkFoto: null,
                linkVideo: null,
              },
            ],
            observacao: null,
          },
        ],
      },
    ],
  },
  {
    id: 1,
    nome: "GNSS",
    equipamentos: [
      {
        id: 1,
        nome: "i73",
        procedimentos: [
          {
            id: 3,
            titulo: "Configuração NTRIP",
            slug: "configuracao-ntrip",
            descricao:
              "Conexão do GNSS à rede NTRIP, configuração no coletor e verificação da solução fixa.",
            software: "LandStar 8",
            versaoSoftware: null,
            passos: [
              {
                descricao: "Conectar o coletor ao receptor GNSS via Bluetooth ou Wi-Fi.",
                linkFoto: null,
                linkVideo: null,
              },
              {
                descricao:
                  "Confirmar recebimento das correções e aguardar solução Fixa antes de iniciar a coleta.",
                linkFoto: null,
                linkVideo: null,
              },
            ],
            observacao: null,
          },
        ],
      },
      {
        id: 2,
        nome: "i93",
        procedimentos: [
          {
            id: 2,
            titulo: "Base e Rover",
            slug: "base-e-rover",
            descricao:
              "Configuração do receptor base, transmissão de correções via rádio e conexão do rover.",
            software: "LandStar 8",
            versaoSoftware: "8.0.1.7",
            passos: [
              {
                descricao:
                  "Instalar e nivelar a base sobre o marco conhecido e medir a altura da antena.",
                linkFoto: "https://res.cloudinary.com/exemplo/base-instalada.jpg",
                linkVideo: null,
              },
              {
                descricao:
                  "Configurar frequência, protocolo e potência do rádio interno ou externo.",
                linkFoto: null,
                linkVideo: null,
              },
              {
                descricao:
                  "Parear o rover no mesmo canal e validar coordenadas em ponto de controle.",
                linkFoto: null,
                linkVideo: null,
              },
            ],
            observacao: null,
          },
          {
            id: 1,
            titulo: "Configuração NTRIP",
            slug: "configuracao-ntrip",
            descricao:
              "Conexão do GNSS à rede NTRIP, configuração no coletor e verificação da solução fixa.",
            software: "LandStar 8",
            versaoSoftware: "8.0.1.7",
            passos: [
              {
                descricao: "Conectar o coletor ao receptor GNSS via Bluetooth.",
                linkFoto: null,
                linkVideo: "https://youtu.be/exemplo",
              },
              {
                descricao:
                  "Selecionar o perfil de trabalho NTRIP com endereço, porta e credenciais da rede.",
                linkFoto: null,
                linkVideo: null,
              },
              {
                descricao:
                  "Confirmar recebimento das correções e aguardar solução Fixa antes de iniciar a coleta.",
                linkFoto: null,
                linkVideo: null,
              },
            ],
            observacao: "Conferir o pareamento antes de sair para o campo.",
          },
        ],
      },
    ],
  },
];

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

export default function EquipamentosCampoPage() {
  const [categoriaSelecionadaId, definirCategoriaSelecionadaId] = useState(CATEGORIAS_EXEMPLO[0].id);
  const [equipamentoSelecionadoId, definirEquipamentoSelecionadoId] = useState<number | null>(null);

  const categoriaAtiva =
    CATEGORIAS_EXEMPLO.find((categoria) => categoria.id === categoriaSelecionadaId) ??
    CATEGORIAS_EXEMPLO[0];
  // Ao trocar de categoria, o equipamento anterior não pertence à nova e cai no primeiro dela.
  const equipamentoAtivo =
    categoriaAtiva.equipamentos.find((equipamento) => equipamento.id === equipamentoSelecionadoId) ??
    categoriaAtiva.equipamentos[0];

  return (
    <>
      <CabecalhoPagina
        secao="Manual de Campo"
        titulo="Equipamentos e Procedimentos"
        descricao="Configuração e operação de cada equipamento, organizadas por tipo de aparelho."
      />

      <div className="flex flex-col gap-5">
        <GrupoOpcoes
          idRotulo="rotulo-categorias-equipamento"
          rotulo="Categoria"
          opcoes={CATEGORIAS_EXEMPLO}
          idSelecionado={categoriaAtiva.id}
          aoSelecionar={definirCategoriaSelecionadaId}
        />

        {equipamentoAtivo ? (
          <>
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
                        ...(procedimento.software
                          ? [{ rotulo: "Software", valor: procedimento.software }]
                          : []),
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
          </>
        ) : (
          <EstadoVazio mensagem="Nenhum equipamento cadastrado nesta categoria." />
        )}
      </div>
    </>
  );
}
