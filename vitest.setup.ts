import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, vi } from "vitest";
import { loginSimulado } from "@/__tests__/loginSimulado";

// Clerk simulado (ver src/__tests__/loginSimulado.ts). No servidor, `auth.protect()` recusa quem não
// entrou, como o de verdade; na tela, <Show> mostra o conteúdo conforme o login.
vi.mock("@clerk/nextjs/server", () => ({
  auth: Object.assign(async () => ({ userId: loginSimulado.logado ? "usuario_teste" : null }), {
    protect: async () => {
      if (!loginSimulado.logado) throw new Error("Não autenticado (401).");
    },
  }),
}));

vi.mock("@clerk/nextjs", () => ({
  Show: ({ when, children }: { when: "signed-in" | "signed-out"; children: ReactNode }) =>
    (when === "signed-in") === loginSimulado.logado ? children : null,
  UserButton: () => createElement("button", { type: "button" }, "Perfil"),
}));

// O jsdom não implementa matchMedia; os testes simulam uma tela larga (desktop).
window.matchMedia = (consulta: string) =>
  ({ matches: false, media: consulta }) as MediaQueryList;

afterEach(() => {
  cleanup();
  loginSimulado.logado = true;
});
