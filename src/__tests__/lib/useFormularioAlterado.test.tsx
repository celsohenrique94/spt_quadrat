import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useLayoutEffect, useState } from "react";
import { describe, expect, it } from "vitest";
import { useFormularioAlterado } from "@/lib/useFormularioAlterado";

const REGISTRO = { id: 1 };

function Formulario({
  mexer,
  registro = REGISTRO,
}: {
  mexer?: (formulario: HTMLFormElement) => void;
  registro?: object;
}) {
  const { refFormulario, alterado, aoMudarFormulario } = useFormularioAlterado(registro);
  const [cidade, definirCidade] = useState("Curitiba");
  const [uf, definirUf] = useState("PR");
  // Roda antes da conferência do hook: faz o papel de quem mexe no formulário antes de a página carregar.
  useLayoutEffect(() => {
    if (refFormulario.current) mexer?.(refFormulario.current);
  }, [mexer, refFormulario]);

  return (
    <form ref={refFormulario} onChange={aoMudarFormulario}>
      <input aria-label="Nome" name="nome" defaultValue="João da Silva" />
      <input aria-label="GNSS" type="checkbox" name="equipamento" value="1" defaultChecked />
      <select aria-label="Tipo" name="tipo" defaultValue="2">
        <option value="1">Cadastral</option>
        <option value="2">Planialtimétrico</option>
      </select>
      <input aria-label="Cidade" name="cidade" value={cidade} onChange={(evento) => definirCidade(evento.target.value)} />
      <select aria-label="UF" name="uf" value={uf} onChange={(evento) => definirUf(evento.target.value)}>
        <option>PR</option>
        <option>SC</option>
      </select>
      <p>{alterado ? "com alteração" : "sem alteração"}</p>
    </form>
  );
}

describe("useFormularioAlterado — digitação", () => {
  it("libera ao mudar e bloqueia ao desfazer", async () => {
    render(<Formulario />);
    await new Promise((pronto) => setTimeout(pronto, 0));
    const nome = screen.getByLabelText("Nome");
    nome.focus();

    fireEvent.change(nome, { target: { value: "João" } });
    expect(await screen.findByText("com alteração")).toBeInTheDocument();
    fireEvent.change(nome, { target: { value: "João da Silva" } });
    expect(await screen.findByText("sem alteração")).toBeInTheDocument();
  });
});

describe("useFormularioAlterado — formulário mexido antes de a página carregar", () => {
  it("sem nada mexido, começa sem alteração, também com campos controlados pelo React", async () => {
    render(<Formulario />);
    // Dá tempo de o efeito do hook rodar antes de conferir.
    await new Promise((pronto) => setTimeout(pronto, 0));
    expect(screen.getByText("sem alteração")).toBeInTheDocument();
  });

  it.each([
    [
      "um texto digitado",
      (formulario: HTMLFormElement) => {
        (formulario.elements.namedItem("nome") as HTMLInputElement).value = "João";
      },
    ],
    [
      "uma caixa desmarcada",
      (formulario: HTMLFormElement) => {
        (formulario.elements.namedItem("equipamento") as HTMLInputElement).checked = false;
      },
    ],
    [
      "outra opção escolhida",
      (formulario: HTMLFormElement) => {
        (formulario.elements.namedItem("tipo") as HTMLSelectElement).value = "1";
      },
    ],
  ])("com %s, o Salvar fica liberado", async (_caso, mexer) => {
    render(<Formulario mexer={mexer} />);
    expect(await screen.findByText("com alteração")).toBeInTheDocument();
  });

  // Num campo controlado, o React já aplicou a digitação: o valor bate com o desenhado, mas o foco denuncia.
  it("com um campo já em foco, o Salvar fica liberado", async () => {
    render(<Formulario mexer={(formulario) => (formulario.elements.namedItem("cidade") as HTMLInputElement).focus()} />);
    expect(await screen.findByText("com alteração")).toBeInTheDocument();
  });

  it("depois de salvar com o foco num campo (Enter), volta a bloquear", async () => {
    const { rerender } = render(<Formulario />);
    await new Promise((pronto) => setTimeout(pronto, 0));
    screen.getByLabelText("Cidade").focus();

    // Salvar com sucesso traz o registro de novo, como outro objeto.
    rerender(<Formulario registro={{ id: 1 }} />);

    await new Promise((pronto) => setTimeout(pronto, 0));
    await waitFor(() => expect(screen.getByText("sem alteração")).toBeInTheDocument());
  });
});
