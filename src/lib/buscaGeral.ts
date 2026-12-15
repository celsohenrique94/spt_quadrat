import {
  listarElementosConsulta,
  listarEquipamentosConsulta,
  listarRepresentacoesConsulta,
  listarSoftwaresConsulta,
  listarTemplatesConsulta,
  listarTutoriaisConsulta,
} from "@/lib/consulta";
import { PARAMETRO_EQUIPAMENTO, PARAMETRO_ITEM } from "@/lib/enderecoConsulta";

export interface ResultadoBusca {
  chave: string;
  secao: string;
  etiqueta?: string;
  nome: string;
  complemento?: string;
  textoBusca: string;
  caminho: string;
}

function comParametros(caminho: string, parametros: Record<string, string>) {
  return `${caminho}?${new URLSearchParams(parametros).toString()}`;
}

// Tudo o que a busca geral procura, já na ordem das seções. Usa as mesmas leituras em cache das páginas de
// consulta: salvar algo no admin renova a busca junto. Cada resultado leva ao item aberto na página dele
// (?item=...); os templates levam à página de Templates, que não tem item no endereço.
export async function montarIndiceBusca(): Promise<ResultadoBusca[]> {
  const [elementos, representacoes, categoriasEquipamento, softwares, templates] = await Promise.all([
    listarElementosConsulta(),
    listarRepresentacoesConsulta(),
    listarEquipamentosConsulta(),
    listarSoftwaresConsulta(),
    listarTemplatesConsulta(),
  ]);
  const tutoriaisPorSoftware = await Promise.all(
    softwares.map(async (software) => ({ software, tutoriais: await listarTutoriaisConsulta(software.slug) })),
  );

  return [
    ...elementos.map((elemento) => ({
      chave: `elemento-${elemento.slug}`,
      secao: "Códigos e Elementos",
      etiqueta: elemento.codigo,
      nome: elemento.nome,
      complemento: elemento.tipoElemento.nome,
      textoBusca: `${elemento.codigo} ${elemento.nome} ${elemento.categoriaElemento.nome}`,
      caminho: comParametros("/manual-campo", { [PARAMETRO_ITEM]: elemento.slug }),
    })),
    ...representacoes.map((representacao) => ({
      chave: `desenho-${representacao.slug}`,
      secao: "Procedimentos de Desenho",
      etiqueta: representacao.codigo,
      nome: representacao.nome,
      textoBusca: `${representacao.codigo} ${representacao.nome}`,
      caminho: comParametros("/manual-desenho/procedimentos", { [PARAMETRO_ITEM]: representacao.slug }),
    })),
    ...categoriasEquipamento.flatMap((categoria) =>
      categoria.equipamentos.flatMap((equipamento) =>
        equipamento.procedimentos.map((procedimento) => ({
          chave: `procedimento-${equipamento.slug}-${procedimento.slug}`,
          secao: "Equipamentos e Procedimentos",
          nome: procedimento.titulo,
          complemento: equipamento.nome,
          textoBusca: `${procedimento.titulo} ${equipamento.nome} ${categoria.nome}`,
          caminho: comParametros("/manual-campo/equipamentos", {
            [PARAMETRO_EQUIPAMENTO]: equipamento.slug,
            [PARAMETRO_ITEM]: procedimento.slug,
          }),
        })),
      ),
    ),
    ...tutoriaisPorSoftware.flatMap(({ software, tutoriais }) =>
      tutoriais.map((tutorial) => ({
        chave: `tutorial-${software.slug}-${tutorial.slug}`,
        secao: software.nome,
        etiqueta: tutorial.rotulo,
        nome: tutorial.titulo,
        complemento: tutorial.categoriaTutorial.nome,
        textoBusca: `${tutorial.rotulo} ${tutorial.titulo} ${tutorial.comando ?? ""} ${tutorial.categoriaTutorial.nome}`,
        caminho: comParametros(software.caminho, { [PARAMETRO_ITEM]: tutorial.slug }),
      })),
    ),
    ...templates.map((template) => ({
      chave: `template-${template.id}`,
      secao: "Templates e Materiais",
      etiqueta: template.tipoArquivo.nome,
      nome: template.titulo,
      complemento: template.contrato.nome,
      textoBusca: `${template.titulo} ${template.contrato.nome} ${template.atividade.nome} ${template.tipoArquivo.nome}`,
      caminho: "/manual-desenho/templates",
    })),
  ];
}
