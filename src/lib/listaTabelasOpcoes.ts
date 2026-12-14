// Nome e endereço de cada tabela de opções, num arquivo que não acessa o banco: assim a barra lateral,
// que roda no navegador, e as páginas do admin usam a mesma lista. Dentro de cada grupo da barra lateral, as
// opções aparecem nesta ordem.
export const LISTA_TABELAS_OPCOES = [
  { chave: "tipos-elemento", titulo: "Tipos de elemento" },
  { chave: "categorias-elemento", titulo: "Categorias de elemento" },
  { chave: "softwares", titulo: "Softwares" },
  { chave: "categorias-tutorial", titulo: "Categorias de tutorial" },
  { chave: "contratos", titulo: "Contratos" },
  { chave: "atividades", titulo: "Atividades" },
  { chave: "tipos-arquivo", titulo: "Tipos de arquivo" },
  { chave: "categorias-equipamento", titulo: "Categorias de equipamento" },
  { chave: "equipamentos", titulo: "Equipamentos" },
  { chave: "tipos-servico", titulo: "Tipos de serviço" },
] as const;

export type ChaveTabelaOpcao = (typeof LISTA_TABELAS_OPCOES)[number]["chave"];

export function caminhoTabelaOpcao(chave: ChaveTabelaOpcao) {
  return `/admin/opcoes/${chave}`;
}

// Aviso dos formulários que dependem da tabela, quando ela ainda está vazia.
export const AVISO_TABELA_VAZIA: Record<ChaveTabelaOpcao, string> = {
  "tipos-elemento": "Nenhum tipo de elemento cadastrado.",
  "categorias-elemento": "Nenhuma categoria de elemento cadastrada.",
  softwares: "Nenhum software cadastrado.",
  "categorias-tutorial": "Nenhuma categoria de tutorial cadastrada.",
  contratos: "Nenhum contrato cadastrado.",
  atividades: "Nenhuma atividade cadastrada.",
  "tipos-arquivo": "Nenhum tipo de arquivo cadastrado.",
  "categorias-equipamento": "Nenhuma categoria de equipamento cadastrada.",
  equipamentos: "Nenhum equipamento cadastrado.",
  "tipos-servico": "Nenhum tipo de serviço cadastrado.",
};
