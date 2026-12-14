import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ConsultaTemplates } from "@/components/ConsultaTemplates";
import type { TemplateConsulta } from "@/lib/consulta";

const TEMPLATES: TemplateConsulta[] = [
  {
    id: 1,
    titulo: "Template Levantamento Cadastral",
    descricao: "Arquivo base com layers, estilos de ponto e carimbo padrão.",
    versao: "2026.1",
    linkDownload: "https://drive.google.com/cadastral",
    observacao: null,
    contrato: { nome: "PMC" },
    atividade: { nome: "Levantamento Cadastral" },
    tipoArquivo: { nome: "DWT" },
  },
  {
    id: 2,
    titulo: "Template Planialtimétrico",
    descricao: "Modelo padrão para curvas de nível e perfis.",
    versao: "2026.1",
    linkDownload: "https://drive.google.com/planialtimetrico",
    observacao: null,
    contrato: { nome: "IPPUC" },
    atividade: { nome: "Planialtimetria" },
    tipoArquivo: { nome: "DWT" },
  },
];

describe("ConsultaTemplates", () => {
  it("combina busca e filtros, e mostra o estado vazio quando nada corresponde", async () => {
    const usuario = userEvent.setup();
    render(<ConsultaTemplates templates={TEMPLATES} />);

    expect(screen.getByText("2 materiais")).toBeInTheDocument();

    await usuario.selectOptions(screen.getByLabelText("Contrato"), "PMC");
    expect(screen.getByText("1 material")).toBeInTheDocument();
    expect(screen.getByText("Template Levantamento Cadastral")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", "https://drive.google.com/cadastral");

    await usuario.type(screen.getByRole("searchbox", { name: "Buscar material" }), "planialtimetria");
    expect(screen.getByText("Nenhum material encontrado com esses filtros.")).toBeInTheDocument();
  });
});
