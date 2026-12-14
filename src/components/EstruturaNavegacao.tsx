"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BarraLateral, type GrupoBarraLateral } from "@/components/BarraLateral";
import { Header } from "@/components/Header";
import {
  IconeCadastros,
  IconeManualCampo,
  IconeManualDesenho,
  IconeOpcoes,
  IconePainel,
} from "@/components/Icones";
import { caminhoTabelaOpcao, LISTA_TABELAS_OPCOES } from "@/lib/listaTabelasOpcoes";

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
      { rotulo: "Civil 3D", caminho: "/manual-desenho", correspondenciaExata: true },
      { rotulo: "Procedimentos de Desenho", caminho: "/manual-desenho/procedimentos" },
      { rotulo: "Templates e Materiais", caminho: "/manual-desenho/templates" },
      { rotulo: "ClickUp", caminho: "/manual-desenho/clickup" },
    ],
  },
];

const GRUPOS_ADMIN: GrupoBarraLateral[] = [
  {
    titulo: "Geral",
    icone: <IconePainel />,
    itens: [{ rotulo: "Visão Geral", caminho: "/admin", correspondenciaExata: true }],
  },
  {
    titulo: "Cadastros",
    icone: <IconeCadastros />,
    itens: [
      { rotulo: "Elementos", caminho: "/admin/elementos" },
      { rotulo: "Procedimentos", caminho: "/admin/procedimentos" },
      { rotulo: "Tutoriais", caminho: "/admin/tutoriais" },
      { rotulo: "Templates", caminho: "/admin/templates" },
      { rotulo: "Ordens de serviço", caminho: "/admin/ordens-servico" },
    ],
  },
  {
    titulo: "Opções",
    icone: <IconeOpcoes />,
    itens: LISTA_TABELAS_OPCOES.map(({ chave, titulo }) => ({
      rotulo: titulo,
      caminho: caminhoTabelaOpcao(chave),
    })),
  },
];

export function EstruturaNavegacao({ children }: { children: ReactNode }) {
  const rotaAtual = usePathname();
  const [menuAberto, definirMenuAberto] = useState(false);

  const rotaAdminAtiva = rotaAtual === "/admin" || rotaAtual.startsWith("/admin/");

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
      <Header
        menuAberto={menuAberto}
        rotaAdminAtiva={rotaAdminAtiva}
        aoAlternarMenu={alternarMenu}
        aoNavegar={fecharMenu}
      />

      {/* Na impressão a barra lateral some; sem o print:block, a coluna dela continuaria na folha larga (paisagem)
          e o conteúdo seria espremido nos 264px. */}
      <div className="grid flex-1 grid-cols-1 w-full max-w-[1320px] mx-auto lg:grid-cols-[264px_minmax(0,1fr)] print:block">
        <BarraLateral
          grupos={rotaAdminAtiva ? GRUPOS_ADMIN : GRUPOS_DOCUMENTACAO}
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
