import { describe, expect, it } from "vitest";
import { caminhoDoAdmin } from "@/lib/login";

describe("caminhoDoAdmin", () => {
  it.each(["/admin", "/admin/", "/admin/elementos", "/admin/opcoes/contratos/editar"])("%s é do painel", (caminho) => {
    expect(caminhoDoAdmin(caminho)).toBe(true);
  });

  it.each(["/", "/entrar", "/administrativo", "/manual-campo", "/manual-desenho/admin"])(
    "%s não é do painel",
    (caminho) => {
      expect(caminhoDoAdmin(caminho)).toBe(false);
    },
  );
});
