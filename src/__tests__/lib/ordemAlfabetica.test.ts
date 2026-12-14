import { describe, expect, it } from "vitest";
import { ordemAlfabetica } from "@/lib/ordemAlfabetica";

const ordenar = (textos: string[]) => textos.toSorted(ordemAlfabetica.compare);

describe("ordemAlfabetica", () => {
  it("põe palavras acentuadas junto da letra sem acento, e não no fim da lista", () => {
    expect(ordenar(["Bueiro", "Água", "Árvore", "Alambrado"])).toEqual(["Água", "Alambrado", "Árvore", "Bueiro"]);
  });

  it("não separa maiúsculas de minúsculas", () => {
    expect(ordenar(["poste", "Muro", "árvore"])).toEqual(["árvore", "Muro", "poste"]);
  });

  it("ordena os números pelo valor: E2 vem antes de E10", () => {
    expect(ordenar(["E10", "E2", "E1"])).toEqual(["E1", "E2", "E10"]);
  });
});
