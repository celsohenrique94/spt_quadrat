import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormularioElemento } from "@/components/FormularioElemento";
import type { ElementoCadastrado } from "@/lib/elementosCampo";
import type { EstadoFormulario } from "@/lib/estadoFormulario";
import { salvarEAguardarResposta } from "@/__tests__/auxiliaresFormulario";

type Acao = (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;

const OPCOES = {
  tiposElemento: [
    { id: 1, nome: "Linha" },
    { id: 2, nome: "Ponto" },
  ],
  categoriasElemento: [{ id: 3, nome: "Viário" }],
};

const ELEMENTOS: ElementoCadastrado[] = [
  {
    id: 1,
    codigo: "MF I",
    nome: "Meio Fio Inferior",
    tipoElementoId: 1,
    categoriaElementoId: 3,
    descricao: "Coletar na base do meio-fio.",
    linkFoto: null,
    linkVideo: null,
    observacao: null,
    representacaoDesenho: {
      descricao: "Polilinha contínua.",
      linkSimbolo: "https://res.cloudinary.com/demo/mf.png",
      linkVideo: null,
      observacao: null,
    },
  },
  {
    id: 2,
    codigo: "PTO BUS",
    nome: "Ponto De Ônibus",
    tipoElementoId: 2,
    categoriaElementoId: 3,
    descricao: null,
    linkFoto: null,
    linkVideo: null,
    observacao: null,
    representacaoDesenho: { descricao: null, linkSimbolo: null, linkVideo: null, observacao: null },
  },
];

function parteDesenho() {
  return within(screen.getByRole("group", { name: "Desenho" }));
}

function renderizarEditar(acao: Acao = vi.fn<Acao>()) {
  return render(
    <FormularioElemento acao={acao} modo="editar" opcoes={OPCOES} elementosCadastrados={ELEMENTOS} />,
  );
}

describe("FormularioElemento — busca do Editar", () => {
  it("busca pelo código ou pelo nome, sem acento e sem diferenciar maiúsculas", async () => {
    const usuario = userEvent.setup();
    renderizarEditar();

    expect(screen.getByText("2 resultados")).toBeInTheDocument();

    await usuario.type(screen.getByLabelText("Buscar código ou nome"), "onibus");
    expect(screen.getByText("1 resultado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ponto De Ônibus/ })).toBeInTheDocument();

    await usuario.clear(screen.getByLabelText("Buscar código ou nome"));
    await usuario.type(screen.getByLabelText("Buscar código ou nome"), "mf i");
    expect(screen.getByRole("button", { name: /Meio Fio Inferior/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Ponto De Ônibus/ })).not.toBeInTheDocument();
  });

  it("ao escolher, destaca o elemento e preenche as partes Campo e Desenho", async () => {
    const usuario = userEvent.setup();
    renderizarEditar();

    expect(screen.queryByLabelText("Código (também é a layer)")).not.toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: /Meio Fio Inferior/ }));

    expect(screen.getByRole("button", { name: /Meio Fio Inferior/ })).toHaveAttribute("aria-current", "true");
    expect(screen.getByLabelText("Código (também é a layer)")).toHaveValue("MF I");
    expect(screen.getByLabelText("Tipo")).toHaveValue("1");
    expect(screen.getByLabelText(/Orientações de campo/)).toHaveValue("Coletar na base do meio-fio.");
    expect(parteDesenho().getByLabelText(/Orientações de desenho/)).toHaveValue("Polilinha contínua.");
    expect(parteDesenho().getByLabelText(/Link do símbolo técnico/)).toHaveValue(
      "https://res.cloudinary.com/demo/mf.png",
    );

    await usuario.click(screen.getByRole("button", { name: /Ponto De Ônibus/ }));
    expect(screen.getByLabelText("Código (também é a layer)")).toHaveValue("PTO BUS");
    expect(parteDesenho().getByLabelText(/Orientações de desenho/)).toHaveValue("");
  });

  it("envia os campos do Desenho com o prefixo e mostra o erro no campo certo, sem levá-lo para outro elemento", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async (_estado, formulario) => ({
      situacao: "erro",
      erros: { "desenho.linkSimbolo": "Informe um link válido, começando com https://." },
      valores: Object.fromEntries([...formulario.entries()].map(([campo, valor]) => [campo, String(valor)])),
    }));
    renderizarEditar(acao);

    await usuario.click(screen.getByRole("button", { name: /Meio Fio Inferior/ }));
    await usuario.clear(parteDesenho().getByLabelText(/Link do símbolo técnico/));
    await usuario.type(parteDesenho().getByLabelText(/Link do símbolo técnico/), "simbolo.png");
    await salvarEAguardarResposta(usuario, acao);

    const enviado = acao.mock.calls[0][1];
    expect(enviado.get("id")).toBe("1");
    expect(enviado.get("desenho.linkSimbolo")).toBe("simbolo.png");
    expect(enviado.get("desenho.descricao")).toBe("Polilinha contínua.");

    expect(await parteDesenho().findByText("Informe um link válido, começando com https://.")).toHaveClass(
      "text-erro",
    );
    expect(parteDesenho().getByLabelText(/Link do símbolo técnico/)).toHaveValue("simbolo.png");

    await usuario.click(screen.getByRole("button", { name: /Ponto De Ônibus/ }));
    expect(screen.queryByText("Informe um link válido, começando com https://.")).not.toBeInTheDocument();
    expect(parteDesenho().getByLabelText(/Link do símbolo técnico/)).toHaveValue("");
  });
});

describe("FormularioElemento — cadastros que faltam", () => {
  it("sem tipos de elemento, avisa no Tipo e leva ao cadastro em outra aba", () => {
    render(<FormularioElemento acao={vi.fn<Acao>()} modo="registrar" opcoes={{ ...OPCOES, tiposElemento: [] }} />);

    expect(screen.getByLabelText("Tipo")).toBeDisabled();
    expect(screen.getByText(/Nenhum tipo de elemento cadastrado\./)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Opções → Tipos de elemento" })).toHaveAttribute(
      "href",
      "/admin/opcoes/tipos-elemento/registrar",
    );
    expect(screen.getByLabelText("Categoria")).toBeEnabled();
  });
});

describe("FormularioElemento — Registrar", () => {
  it("em dois registros seguidos, o segundo começa sem a imagem do primeiro", async () => {
    const usuario = userEvent.setup();
    const acao = vi.fn<Acao>(async () => ({
      situacao: "sucesso",
      mensagem: "Registro concluído.",
      erros: {},
      valores: {},
    }));
    render(<FormularioElemento acao={acao} modo="registrar" opcoes={OPCOES} />);

    for (const link of ["https://res.cloudinary.com/demo/um.png", "https://res.cloudinary.com/demo/dois.png"]) {
      await usuario.type(screen.getByLabelText(/Link da foto/), link);
      await salvarEAguardarResposta(usuario, acao);
      expect(screen.getByLabelText(/Link da foto/)).toHaveValue("");
    }
    expect(acao.mock.calls[1][1].get("linkFoto")).toBe("https://res.cloudinary.com/demo/dois.png");
  });
});
