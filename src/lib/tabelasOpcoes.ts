import type { z } from "zod";
import { LISTA_TABELAS_OPCOES, type ChaveTabelaOpcao } from "@/lib/listaTabelasOpcoes";
import { ordemAlfabetica } from "@/lib/ordemAlfabetica";
import { prisma } from "@/lib/prisma";
import {
  errosPorCampo,
  esquemaAtividade,
  esquemaCategoriaElemento,
  esquemaCategoriaEquipamento,
  esquemaCategoriaTutorial,
  esquemaContrato,
  esquemaEquipamento,
  esquemaSoftware,
  esquemaTipoArquivo,
  esquemaTipoElemento,
  esquemaTipoServico,
} from "@/lib/validacoes";

export interface OpcaoCadastrada {
  id: number;
  nome: string;
  // Só nas tabelas que pertencem a outra (categoria de tutorial → software, equipamento → categoria).
  paiId?: number;
}

interface TabelaPai {
  campo: string;
  rotulo: string;
  tabela: ChaveTabelaOpcao;
  listar: () => Promise<OpcaoCadastrada[]>;
}

type ResultadoValidacao =
  | { sucesso: true; nome: string; gravar: (id: number | null) => Promise<unknown> }
  | { sucesso: false; erros: Record<string, string> };

export interface TabelaOpcao {
  titulo: string;
  descricao: string;
  exemplo: string;
  pai?: TabelaPai;
  listar: () => Promise<OpcaoCadastrada[]>;
  validar: (entrada: unknown) => ResultadoValidacao;
}

function ordenarPorNome(opcoes: OpcaoCadastrada[]) {
  return opcoes.toSorted((primeira, segunda) => ordemAlfabetica.compare(primeira.nome, segunda.nome));
}

interface DefinicaoTabela<Dados extends { nome: string }> {
  descricao: string;
  exemplo: string;
  esquema: z.ZodType<Dados>;
  pai?: TabelaPai;
  listar: () => Promise<OpcaoCadastrada[]>;
  registrar: (dados: Dados) => Promise<unknown>;
  editar: (id: number, dados: Dados) => Promise<unknown>;
}

function definirTabela<Dados extends { nome: string }>({
  esquema,
  listar,
  registrar,
  editar,
  ...apresentacao
}: DefinicaoTabela<Dados>): Omit<TabelaOpcao, "titulo"> {
  return {
    ...apresentacao,
    listar: async () => ordenarPorNome(await listar()),
    validar: (entrada) => {
      const resultado = esquema.safeParse(entrada);
      if (!resultado.success) return { sucesso: false, erros: errosPorCampo(resultado.error) };
      const dados = resultado.data;
      return {
        sucesso: true,
        nome: dados.nome,
        gravar: (id) => (id === null ? registrar(dados) : editar(id, dados)),
      };
    },
  };
}

const SELECAO_OPCAO = { id: true, nome: true } as const;

const listarSoftwares = async () =>
  ordenarPorNome(await prisma.software.findMany({ select: SELECAO_OPCAO }));

const listarCategoriasEquipamento = async () =>
  ordenarPorNome(await prisma.categoriaEquipamento.findMany({ select: SELECAO_OPCAO }));

// O nome e o endereço de cada tabela ficam em LISTA_TABELAS_OPCOES. O Record exige uma definição
// para cada chave da lista: se uma tabela entrar na lista sem definição aqui, o TypeScript acusa.
const DEFINICOES_TABELAS_OPCOES: Record<ChaveTabelaOpcao, Omit<TabelaOpcao, "titulo">> = {
  "tipos-elemento": definirTabela({
    descricao: "Tipo do elemento (campo e desenho usam o mesmo).",
    exemplo: "Ex.: Ponto",
    esquema: esquemaTipoElemento,
    listar: () => prisma.tipoElemento.findMany({ select: SELECAO_OPCAO }),
    registrar: (dados) => prisma.tipoElemento.create({ data: dados }),
    editar: (id, dados) => prisma.tipoElemento.update({ where: { id }, data: dados }),
  }),
  "categorias-elemento": definirTabela({
    descricao: "Categoria do elemento.",
    exemplo: "Ex.: Drenagem",
    esquema: esquemaCategoriaElemento,
    listar: () => prisma.categoriaElemento.findMany({ select: SELECAO_OPCAO }),
    registrar: (dados) => prisma.categoriaElemento.create({ data: dados }),
    editar: (id, dados) => prisma.categoriaElemento.update({ where: { id }, data: dados }),
  }),
  softwares: definirTabela({
    descricao: "Softwares que têm tutoriais.",
    exemplo: "Ex.: Civil 3D",
    esquema: esquemaSoftware,
    listar: listarSoftwares,
    registrar: (dados) => prisma.software.create({ data: dados }),
    editar: (id, dados) => prisma.software.update({ where: { id }, data: dados }),
  }),
  "categorias-tutorial": definirTabela({
    descricao: "Categoria do tutorial; cada uma pertence a um software.",
    exemplo: "Ex.: Superfícies",
    esquema: esquemaCategoriaTutorial,
    pai: { campo: "softwareId", rotulo: "Software", tabela: "softwares", listar: listarSoftwares },
    listar: async () =>
      (await prisma.categoriaTutorial.findMany({ select: { ...SELECAO_OPCAO, softwareId: true } })).map(
        ({ softwareId, ...opcao }) => ({ ...opcao, paiId: softwareId }),
      ),
    registrar: (dados) => prisma.categoriaTutorial.create({ data: dados }),
    editar: (id, dados) => prisma.categoriaTutorial.update({ where: { id }, data: dados }),
  }),
  contratos: definirTabela({
    descricao: "Contrato do template.",
    exemplo: "Ex.: IPPUC",
    esquema: esquemaContrato,
    listar: () => prisma.contrato.findMany({ select: SELECAO_OPCAO }),
    registrar: (dados) => prisma.contrato.create({ data: dados }),
    editar: (id, dados) => prisma.contrato.update({ where: { id }, data: dados }),
  }),
  atividades: definirTabela({
    descricao: "Atividade do template.",
    exemplo: "Ex.: Projeto de Subdivisão",
    esquema: esquemaAtividade,
    listar: () => prisma.atividade.findMany({ select: SELECAO_OPCAO }),
    registrar: (dados) => prisma.atividade.create({ data: dados }),
    editar: (id, dados) => prisma.atividade.update({ where: { id }, data: dados }),
  }),
  "tipos-arquivo": definirTabela({
    descricao: "Tipo do arquivo para download.",
    exemplo: "Ex.: DWT",
    esquema: esquemaTipoArquivo,
    listar: () => prisma.tipoArquivo.findMany({ select: SELECAO_OPCAO }),
    registrar: (dados) => prisma.tipoArquivo.create({ data: dados }),
    editar: (id, dados) => prisma.tipoArquivo.update({ where: { id }, data: dados }),
  }),
  "categorias-equipamento": definirTabela({
    descricao: "Tipo de aparelho.",
    exemplo: "Ex.: GNSS",
    esquema: esquemaCategoriaEquipamento,
    listar: listarCategoriasEquipamento,
    registrar: (dados) => prisma.categoriaEquipamento.create({ data: dados }),
    editar: (id, dados) => prisma.categoriaEquipamento.update({ where: { id }, data: dados }),
  }),
  equipamentos: definirTabela({
    descricao: "Modelo do aparelho.",
    exemplo: "Ex.: i93",
    esquema: esquemaEquipamento,
    pai: {
      campo: "categoriaEquipamentoId",
      rotulo: "Categoria de equipamento",
      tabela: "categorias-equipamento",
      listar: listarCategoriasEquipamento,
    },
    listar: async () =>
      (
        await prisma.equipamento.findMany({ select: { ...SELECAO_OPCAO, categoriaEquipamentoId: true } })
      ).map(({ categoriaEquipamentoId, ...opcao }) => ({ ...opcao, paiId: categoriaEquipamentoId })),
    registrar: (dados) => prisma.equipamento.create({ data: dados }),
    editar: (id, dados) => prisma.equipamento.update({ where: { id }, data: dados }),
  }),
  "tipos-servico": definirTabela({
    descricao: "Tipo de serviço da ordem de serviço.",
    exemplo: "Ex.: Georreferenciamento",
    esquema: esquemaTipoServico,
    listar: () => prisma.tipoServico.findMany({ select: SELECAO_OPCAO }),
    registrar: (dados) => prisma.tipoServico.create({ data: dados }),
    editar: (id, dados) => prisma.tipoServico.update({ where: { id }, data: dados }),
  }),
};

// A chave vem do endereço e do formulário, então pode ser qualquer texto: procurar na lista (e não
// direto no objeto) impede que "constructor" ou "toString" encontrem algo herdado.
export function buscarTabelaOpcao(chave: string): TabelaOpcao | undefined {
  const item = LISTA_TABELAS_OPCOES.find((tabela) => tabela.chave === chave);
  return item && { ...DEFINICOES_TABELAS_OPCOES[item.chave], titulo: item.titulo };
}

// Gera as páginas de cada tabela no build (/admin/opcoes/contratos, /admin/opcoes/softwares/registrar...).
export function gerarParametrosTabelasOpcoes() {
  return LISTA_TABELAS_OPCOES.map(({ chave }) => ({ tabela: chave }));
}

// Opções de uma tabela, em ordem alfabética, para os selects dos cadastros (ex.: contratos no Template).
export function listarOpcoes(chave: ChaveTabelaOpcao) {
  return DEFINICOES_TABELAS_OPCOES[chave].listar();
}
