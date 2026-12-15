import { useMemo, useSyncExternalStore } from "react";

// Imita o Next nos testes: pushState, replaceState e o Voltar do navegador atualizam o useSearchParams.
// Uso: vi.mock("next/navigation", () => ({ useSearchParams: useSearchParamsSimulado })).
const EVENTO_TROCA_ENDERECO = "troca-endereco-simulada";

for (const metodo of ["pushState", "replaceState"] as const) {
  const original = window.history[metodo].bind(window.history);
  window.history[metodo] = (...argumentos: Parameters<History["pushState"]>) => {
    original(...argumentos);
    window.dispatchEvent(new Event(EVENTO_TROCA_ENDERECO));
  };
}

function acompanharEndereco(aoMudar: () => void) {
  window.addEventListener("popstate", aoMudar);
  window.addEventListener(EVENTO_TROCA_ENDERECO, aoMudar);
  return () => {
    window.removeEventListener("popstate", aoMudar);
    window.removeEventListener(EVENTO_TROCA_ENDERECO, aoMudar);
  };
}

export function useSearchParamsSimulado() {
  const busca = useSyncExternalStore(acompanharEndereco, () => window.location.search);
  return useMemo(() => new URLSearchParams(busca), [busca]);
}

export function definirEndereco(endereco: string) {
  window.history.replaceState(null, "", endereco);
}

// O vitest.setup.ts simula uma tela larga; isto troca por um celular até o fim do teste (restaurarTela).
const matchMediaOriginal = window.matchMedia;
export function simularCelular() {
  window.matchMedia = (consulta: string) => ({ matches: true, media: consulta }) as MediaQueryList;
}
export function restaurarTela() {
  window.matchMedia = matchMediaOriginal;
}
