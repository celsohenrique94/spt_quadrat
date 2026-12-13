import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// O jsdom não implementa matchMedia; os testes simulam uma tela larga (desktop).
window.matchMedia = (consulta: string) =>
  ({ matches: false, media: consulta }) as MediaQueryList;

afterEach(() => {
  cleanup();
});
