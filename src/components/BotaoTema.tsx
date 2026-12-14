"use client";

import { useLayoutEffect } from "react";
import { IconeLua, IconeSol } from "@/components/Icones";
import { CHAVE_TEMA } from "@/lib/tema";

export function BotaoTema() {
  // Em desenvolvimento o Strict Mode remonta a página e limpa o atributo aplicado pelo script do <head>.
  useLayoutEffect(() => {
    if (localStorage.getItem(CHAVE_TEMA) === "escuro") {
      document.documentElement.setAttribute("data-tema", "escuro");
    }
  }, []);

  const alternarTema = () => {
    const temaEscuroAtivo =
      document.documentElement.getAttribute("data-tema") === "escuro";
    const proximoTema = temaEscuroAtivo ? "claro" : "escuro";

    document.documentElement.setAttribute("data-tema", proximoTema);

    try {
      localStorage.setItem(CHAVE_TEMA, proximoTema);
    } catch {
      // Sem localStorage (ex.: navegação privada) o tema vale só enquanto a página estiver aberta.
    }
  };

  // Os ícones trocam pelo CSS (dark:), sem estado, para o HTML do servidor bater com o do navegador.
  return (
    <button
      type="button"
      aria-label="Alternar entre modo claro e escuro"
      onClick={alternarTema}
      className="grid shrink-0 place-items-center size-10 ml-auto text-tinta bg-fundo border border-linha-forte rounded-md cursor-pointer transition-colors hover:bg-sutil"
    >
      <IconeLua className="size-4.5 dark:hidden" />
      <IconeSol className="hidden size-4.5 dark:block" />
    </button>
  );
}
