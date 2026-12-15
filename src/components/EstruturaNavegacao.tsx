"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BarraLateral, type GrupoBarraLateral, type ItemBarraLateral } from "@/components/BarraLateral";
import { Header } from "@/components/Header";
import {
  IconeElementos,
  IconeEquipamentos,
  IconeManualCampo,
  IconeManualDesenho,
  IconeOrdensServico,
  IconePainel,
  IconeProcedimentos,
  IconeSoftwares,
  IconeTemplates,
  IconeTutoriais,
} from "@/components/Icones";
import type { SoftwareConsulta } from "@/lib/consulta";
import { caminhoTabelaOpcao, LISTA_TABELAS_OPCOES, type ChaveTabelaOpcao } from "@/lib/listaTabelasOpcoes";

const GRUPOS_DOCUMENTACAO: GrupoBarraLateral[] = [
  {
    itens: [{ rotulo: "Início", caminho: "/", correspondenciaExata: true }],
  },
  {
    titulo: "Manual de Campo",
    icone: <IconeManualCampo />,
    itens: [
      { rotulo: "Códigos e Elementos", caminho: "/manual-campo", correspondenciaExata: true },
      { rotulo: "Equipamentos e Procedimentos", caminho: "/manual-campo/equipamentos" },
    ],
  },
  {
    titulo: "Manual de Desenho",
    icone: <IconeManualDesenho />,
    itens: [
      { rotulo: "Procedimentos de Desenho", caminho: "/manual-desenho/procedimentos" },
      { rotulo: "Templates e Materiais", caminho: "/manual-desenho/templates" },
    ],
  },
];

// Sem software cadastrado, o grupo nem aparece: um título sem links não leva a lugar nenhum.
function montarGruposSite(softwares: SoftwareConsulta[]): GrupoBarraLateral[] {
  if (softwares.length === 0) {
    return GRUPOS_DOCUMENTACAO;
  }

  return [
    ...GRUPOS_DOCUMENTACAO,
    {
      titulo: "Softwares",
      icone: <IconeSoftwares />,
      itens: softwares.map(({ nome, caminho }) => ({ rotulo: nome, caminho })),
    },
  ];
}

function itensOpcoes(chaves: ChaveTabelaOpcao[]): ItemBarraLateral[] {
  return LISTA_TABELAS_OPCOES.filter(({ chave }) => chaves.includes(chave)).map(({ chave, titulo }) => ({
    rotulo: titulo,
    caminho: caminhoTabelaOpcao(chave),
  }));
}

// Cada cadastro fica junto das opções que alimentam os selects dele. As categorias de equipamento e os
// equipamentos servem aos Procedimentos e às OS, por isso têm grupo próprio.
const GRUPOS_ADMIN: GrupoBarraLateral[] = [
  {
    titulo: "Geral",
    icone: <IconePainel />,
    itens: [{ rotulo: "Visão Geral", caminho: "/admin", correspondenciaExata: true }],
  },
  {
    titulo: "Elementos",
    icone: <IconeElementos />,
    itens: [
      { rotulo: "Elementos", caminho: "/admin/elementos" },
      ...itensOpcoes(["tipos-elemento", "categorias-elemento"]),
    ],
  },
  {
    titulo: "Procedimentos",
    icone: <IconeProcedimentos />,
    itens: [{ rotulo: "Procedimentos", caminho: "/admin/procedimentos" }],
  },
  {
    titulo: "Tutoriais",
    icone: <IconeTutoriais />,
    itens: [{ rotulo: "Tutoriais", caminho: "/admin/tutoriais" }, ...itensOpcoes(["softwares", "categorias-tutorial"])],
  },
  {
    titulo: "Templates",
    icone: <IconeTemplates />,
    itens: [
      { rotulo: "Templates", caminho: "/admin/templates" },
      ...itensOpcoes(["contratos", "atividades", "tipos-arquivo"]),
    ],
  },
  {
    titulo: "Ordens de serviço",
    icone: <IconeOrdensServico />,
    itens: [{ rotulo: "Ordens de serviço", caminho: "/admin/ordens-servico" }, ...itensOpcoes(["tipos-servico"])],
  },
  {
    titulo: "Equipamentos",
    icone: <IconeEquipamentos />,
    itens: itensOpcoes(["categorias-equipamento", "equipamentos"]),
  },
];

interface PropriedadesEstruturaNavegacao {
  softwares: SoftwareConsulta[];
  children: ReactNode;
}

export function EstruturaNavegacao({ softwares, children }: PropriedadesEstruturaNavegacao) {
  const [menuAberto, definirMenuAberto] = useState(false);

  const alternarMenu = () => {
    definirMenuAberto((estadoAnterior) => !estadoAnterior);
  };

  const fecharMenu = () => {
    definirMenuAberto(false);
  };

  useEffect(() => {
    if (!menuAberto) {
      return;
    }

    const aoPressionarTecla = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        definirMenuAberto(false);
      }
    };

    window.addEventListener("keydown", aoPressionarTecla);
    return () => window.removeEventListener("keydown", aoPressionarTecla);
  }, [menuAberto]);

  return (
    <>
      <Header menuAberto={menuAberto} aoAlternarMenu={alternarMenu} aoNavegar={fecharMenu} />

      {/* Na impressão a barra lateral some; sem o print:block, a coluna dela continuaria na folha larga (paisagem)
          e o conteúdo seria espremido nos 264px. */}
      <div className="grid flex-1 grid-cols-1 w-full max-w-[1320px] mx-auto lg:grid-cols-[264px_minmax(0,1fr)] print:block">
        <BarraLateral
          gruposSite={montarGruposSite(softwares)}
          gruposAdmin={GRUPOS_ADMIN}
          aberta={menuAberto}
          aoSelecionar={fecharMenu}
        />
        <main className="flex flex-col min-w-0 px-4 pt-6 pb-16 gap-6 sm:px-8 sm:pt-10 lg:px-12">
          {children}
        </main>
      </div>

      {menuAberto && (
        <div
          aria-hidden="true"
          onClick={fecharMenu}
          className="fixed inset-x-0 top-15 bottom-0 z-30 bg-black/35 lg:hidden"
        />
      )}
    </>
  );
}
