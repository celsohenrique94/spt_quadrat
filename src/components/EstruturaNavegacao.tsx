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
    ],
  },
  {
    // Mesma ordem e nomes de TABELAS_OPCOES (src/lib/tabelasOpcoes.ts), que não pode ser importado
    // aqui porque acessa o banco e este componente roda no navegador.
    titulo: "Opções",
    icone: <IconeOpcoes />,
    itens: [
      { rotulo: "Tipos de elemento", caminho: "/admin/opcoes/tipos-elemento" },
      { rotulo: "Categorias de elemento", caminho: "/admin/opcoes/categorias-elemento" },
      { rotulo: "Softwares", caminho: "/admin/opcoes/softwares" },
      { rotulo: "Categorias de tutorial", caminho: "/admin/opcoes/categorias-tutorial" },
      { rotulo: "Contratos", caminho: "/admin/opcoes/contratos" },
      { rotulo: "Atividades", caminho: "/admin/opcoes/atividades" },
      { rotulo: "Tipos de arquivo", caminho: "/admin/opcoes/tipos-arquivo" },
      { rotulo: "Categorias de equipamento", caminho: "/admin/opcoes/categorias-equipamento" },
      { rotulo: "Equipamentos", caminho: "/admin/opcoes/equipamentos" },
    ],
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

      <div className="grid flex-1 grid-cols-1 w-full max-w-[1320px] mx-auto lg:grid-cols-[264px_minmax(0,1fr)]">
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
