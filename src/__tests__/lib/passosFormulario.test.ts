import { describe, expect, it } from "vitest";
import {
  errosComChaveDoPasso,
  passosDosValores,
  passosSalvos,
  valoresDosPassos,
} from "@/lib/passosFormulario";

describe("passosDosValores", () => {
  it("monta os passos na ordem da tela, mesmo com chaves fora de sequência", () => {
    const valores = {
      titulo: "Criar Superfície",
      "passos.7.descricao": "Abrir o Prospector",
      "passos.7.linkFoto": "",
      "passos.7.linkVideo": "",
      "passos.2.descricao": "Clicar em Create Surface",
      "passos.2.linkFoto": "https://res.cloudinary.com/demo/passo.png",
      "passos.2.linkVideo": "",
    };

    expect(passosDosValores(valores)).toEqual([
      { chave: "7", descricao: "Abrir o Prospector", linkFoto: "", linkVideo: "" },
      { chave: "2", descricao: "Clicar em Create Surface", linkFoto: "https://res.cloudinary.com/demo/passo.png", linkVideo: "" },
    ]);
  });

  it("devolve lista vazia quando não há passos e ignora nomes parecidos", () => {
    expect(passosDosValores({ titulo: "X", "passos.a.descricao": "x", "passos.1.descricao.extra": "x" })).toEqual([]);
  });

  it("faz o caminho de ida e volta com valoresDosPassos", () => {
    const passos = [{ chave: "3", descricao: "Passo", linkFoto: "", linkVideo: "https://youtu.be/x" }];
    expect(passosDosValores(valoresDosPassos(passos))).toEqual(passos);
  });
});

describe("passosSalvos", () => {
  it("numera as chaves pela posição e troca null por campo vazio", () => {
    expect(passosSalvos([{ descricao: "Conectar o coletor", linkFoto: null, linkVideo: "https://youtu.be/x" }])).toEqual([
      { chave: "0", descricao: "Conectar o coletor", linkFoto: "", linkVideo: "https://youtu.be/x" },
    ]);
  });
});

describe("errosComChaveDoPasso", () => {
  it("troca a posição do passo pela chave e mantém os outros erros", () => {
    const passos = [
      { chave: "4", descricao: "", linkFoto: "", linkVideo: "" },
      { chave: "9", descricao: "ok", linkFoto: "foto.png", linkVideo: "" },
    ];
    const erros = {
      titulo: "Preencha este campo.",
      "passos.0.descricao": "Preencha este campo.",
      "passos.1.linkFoto": "Informe um link válido, começando com https://.",
    };

    expect(errosComChaveDoPasso(erros, passos)).toEqual({
      titulo: "Preencha este campo.",
      "passos.4.descricao": "Preencha este campo.",
      "passos.9.linkFoto": "Informe um link válido, começando com https://.",
    });
  });

  it("mantém o erro da lista inteira (sem passos) como está", () => {
    expect(errosComChaveDoPasso({ passos: "Adicione pelo menos um passo." }, [])).toEqual({
      passos: "Adicione pelo menos um passo.",
    });
  });
});
