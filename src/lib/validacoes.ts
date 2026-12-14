import { z } from "zod";
import { cpfCnpjValido, limparCpfCnpj } from "@/lib/cpfCnpj";
import { montarEnderecoPadronizado, SEPARADOR_EQUIPES, UFS } from "@/lib/ordensServico";
import {
  gerarSlug,
  tratarLimpeza,
  tratarMaiusculas,
  tratarPadraoCodigo,
  tratarSoAsPontas,
  tratarTitulo,
} from "@/lib/tratamentoTexto";

// Cada campo de texto é tratado (seção 2 do doc) e só depois conferido, para que a regra valha
// sobre o que será gravado: "   " vira "" e é recusado como vazio.

export const MENSAGENS = {
  preencha: "Preencha este campo.",
  linkInvalido: "Informe um link válido, começando com https://.",
  selecione: "Selecione uma opção.",
  semPassos: "Adicione pelo menos um passo.",
  semLetraOuNumero: "Use pelo menos uma letra ou número.",
  maximo: (limite: number) => `Use no máximo ${limite} caracteres.`,
  jaExiste: (nome: string) => `Já existe "${nome}".`,
  cpfCnpjInvalido: "Informe um CPF ou CNPJ válido.",
  telefoneInvalido: "Informe o telefone com DDD (10 ou 11 números).",
  emailInvalido: "Informe um e-mail válido.",
  cepInvalido: "Informe o CEP com 8 números.",
  dataInvalida: "Informe uma data válida.",
  diasInvalidos: "Informe um número inteiro de dias, maior que zero.",
  semEquipamentos: "Adicione pelo menos um equipamento.",
  equipeEmBranco: "Preencha a equipe ou remova o campo.",
  equipesLongas: (limite: number) => `As equipes juntas passam de ${limite} caracteres.`,
  numeroNaoConfere: "O número digitado não é o desta OS.",
  versaoSemSoftware: "Preencha o software antes da versão.",
};

// A tela mostra uma mensagem por campo: fica a primeira encontrada.
export function errosPorCampo(erro: z.ZodError) {
  const erros: Record<string, string> = {};
  for (const problema of erro.issues) {
    erros[problema.path.join(".")] ??= problema.message;
  }
  return erros;
}

// Os ids e as quantidades de dias do banco são SMALLINT.
const MAIOR_ID = 32767;

type Tratamento = (texto: string) => string;

function textoObrigatorio(tratar: Tratamento, limite?: number) {
  const conferido = z.string().min(1, MENSAGENS.preencha);
  return z
    .string({ error: MENSAGENS.preencha })
    .transform(tratar)
    .pipe(limite ? conferido.max(limite, MENSAGENS.maximo(limite)) : conferido);
}

// O formulário manda "" quando o campo opcional fica em branco; no banco isso vira NULL.
function textoOpcional(tratar: Tratamento, limite?: number) {
  const conferido = z.string();
  return z
    .string()
    .nullish()
    .transform((texto) => (texto ? tratar(texto) : "") || null)
    .pipe((limite ? conferido.max(limite, MENSAGENS.maximo(limite)) : conferido).nullable());
}

// Nome ou título que também gera o slug: precisa ter ao menos uma letra ou número.
function textoQueGeraSlug(tratar: Tratamento, limite: number) {
  return textoObrigatorio(tratar, limite).refine(
    (texto) => gerarSlug(texto) !== "",
    MENSAGENS.semLetraOuNumero,
  );
}

const linkObrigatorio = z
  .string({ error: MENSAGENS.preencha })
  .transform(tratarSoAsPontas)
  .pipe(z.string().min(1, MENSAGENS.preencha).pipe(z.httpUrl({ error: MENSAGENS.linkInvalido })));

const linkOpcional = z
  .string()
  .nullish()
  .transform((texto) => (texto ? tratarSoAsPontas(texto) : "") || null)
  .pipe(z.httpUrl({ error: MENSAGENS.linkInvalido }).nullable());

// O valor da caixa de seleção chega como texto ("3"); vazio vira 0 e é recusado.
export const opcaoSelecionada = z.coerce
  .number({ error: MENSAGENS.selecione })
  .int(MENSAGENS.selecione)
  .min(1, MENSAGENS.selecione)
  .max(MAIOR_ID, MENSAGENS.selecione);

// ---------- Tabelas de opções ----------

function esquemaOpcao(tratarNome: Tratamento) {
  return z
    .object({ nome: textoQueGeraSlug(tratarNome, 100) })
    .transform((dados) => ({ ...dados, slug: gerarSlug(dados.nome) }));
}

export const esquemaTipoElemento = esquemaOpcao(tratarTitulo);
export const esquemaCategoriaElemento = esquemaOpcao(tratarTitulo);
export const esquemaSoftware = esquemaOpcao(tratarLimpeza);
export const esquemaContrato = esquemaOpcao(tratarMaiusculas);
export const esquemaAtividade = esquemaOpcao(tratarTitulo);
export const esquemaTipoArquivo = esquemaOpcao(tratarMaiusculas);
export const esquemaCategoriaEquipamento = esquemaOpcao(tratarTitulo);
export const esquemaTipoServico = esquemaOpcao(tratarTitulo);

export const esquemaCategoriaTutorial = z
  .object({ softwareId: opcaoSelecionada, nome: textoQueGeraSlug(tratarTitulo, 100) })
  .transform((dados) => ({ ...dados, slug: gerarSlug(dados.nome) }));

export const esquemaEquipamento = z
  .object({ categoriaEquipamentoId: opcaoSelecionada, nome: textoQueGeraSlug(tratarLimpeza, 100) })
  .transform((dados) => ({ ...dados, slug: gerarSlug(dados.nome) }));

// ---------- Passos (coluna JSONB de tutoriais e procedimentos) ----------

// z.object descarta chaves desconhecidas, então só descricao, linkFoto e linkVideo chegam ao banco.
export const esquemaPassos = z
  .array(
    z.object({
      descricao: textoObrigatorio(tratarSoAsPontas),
      linkFoto: linkOpcional,
      linkVideo: linkOpcional,
    }),
    { error: MENSAGENS.semPassos },
  )
  .min(1, MENSAGENS.semPassos);

// ---------- Tabelas de conteúdo ----------
// `ativo` fica de fora: será tratado junto com a tela Editar.

export const esquemaElementoCampo = z
  .object({
    codigo: textoObrigatorio(tratarPadraoCodigo, 20),
    nome: textoQueGeraSlug(tratarTitulo, 100),
    tipoElementoId: opcaoSelecionada,
    categoriaElementoId: opcaoSelecionada,
    descricao: textoOpcional(tratarSoAsPontas),
    linkFoto: linkOpcional,
    linkVideo: linkOpcional,
    observacao: textoOpcional(tratarSoAsPontas),
  })
  .transform((dados) => ({ ...dados, slug: gerarSlug(dados.nome) }));

// O elementoCampoId não vem do formulário: o servidor grava a representação junto com o elemento.
export const esquemaRepresentacaoDesenho = z.object({
  descricao: textoOpcional(tratarSoAsPontas),
  linkSimbolo: linkOpcional,
  linkVideo: linkOpcional,
  observacao: textoOpcional(tratarSoAsPontas),
});

export const esquemaTutorial = z
  .object({
    categoriaTutorialId: opcaoSelecionada,
    rotulo: textoObrigatorio(tratarLimpeza, 100),
    titulo: textoQueGeraSlug(tratarLimpeza, 100),
    comando: textoOpcional(tratarLimpeza, 250),
    descricao: textoObrigatorio(tratarSoAsPontas),
    linkVideo: linkOpcional,
    passos: esquemaPassos,
    observacao: textoOpcional(tratarSoAsPontas),
  })
  .transform((dados) => ({ ...dados, slug: gerarSlug(dados.titulo) }));

export const esquemaProcedimentoEquipamento = z
  .object({
    equipamentoId: opcaoSelecionada,
    titulo: textoQueGeraSlug(tratarLimpeza, 100),
    descricao: textoObrigatorio(tratarSoAsPontas),
    software: textoOpcional(tratarLimpeza, 50),
    versaoSoftware: textoOpcional(tratarLimpeza, 20),
    passos: esquemaPassos,
    observacao: textoOpcional(tratarSoAsPontas),
  })
  .refine((dados) => dados.versaoSoftware === null || dados.software !== null, {
    message: MENSAGENS.versaoSemSoftware,
    path: ["versaoSoftware"],
  })
  .transform((dados) => ({ ...dados, slug: gerarSlug(dados.titulo) }));

export const esquemaTemplateMaterial = z
  .object({
    contratoId: opcaoSelecionada,
    atividadeId: opcaoSelecionada,
    tipoArquivoId: opcaoSelecionada,
    titulo: textoQueGeraSlug(tratarLimpeza, 150),
    descricao: textoObrigatorio(tratarSoAsPontas),
    versao: textoObrigatorio(tratarLimpeza, 20),
    linkDownload: linkObrigatorio,
    observacao: textoOpcional(tratarSoAsPontas),
  })
  .transform((dados) => ({ ...dados, slug: gerarSlug(dados.titulo) }));

// ---------- Ordens de serviço ----------

// Números digitados com pontuação ("83005-000", "(41) 99999-8888") são gravados só com os números.
function somenteNumeros(texto: string) {
  return texto.replace(/\D/g, "");
}

const cpfCnpj = z
  .string({ error: MENSAGENS.preencha })
  .trim()
  .min(1, MENSAGENS.preencha)
  .transform(limparCpfCnpj)
  .refine(cpfCnpjValido, MENSAGENS.cpfCnpjInvalido);

const telefoneOpcional = z
  .string()
  .nullish()
  .transform((texto) => texto?.trim() || null)
  .pipe(
    z
      .string()
      .transform(somenteNumeros)
      .pipe(z.string().regex(/^\d{10,11}$/, MENSAGENS.telefoneInvalido))
      .nullable(),
  );

const emailOpcional = z
  .string()
  .nullish()
  .transform((texto) => texto?.trim().toLowerCase() || null)
  .pipe(z.email({ error: MENSAGENS.emailInvalido }).max(254, MENSAGENS.maximo(254)).nullable());

const uf = z
  .string({ error: MENSAGENS.selecione })
  .transform((texto) => texto.trim().toUpperCase())
  .refine((sigla) => (UFS as readonly string[]).includes(sigla), MENSAGENS.selecione);

const cep = z
  .string({ error: MENSAGENS.preencha })
  .trim()
  .min(1, MENSAGENS.preencha)
  .transform(somenteNumeros)
  .pipe(z.string().regex(/^\d{8}$/, MENSAGENS.cepInvalido));

// O campo de data do navegador manda "AAAA-MM-DD". O banco guarda só a data (DATE): meia-noite em UTC evita que o
// fuso horário mude o dia.
const data = z
  .string({ error: MENSAGENS.preencha })
  .trim()
  .min(1, MENSAGENS.preencha)
  .pipe(z.iso.date({ error: MENSAGENS.dataInvalida }))
  .transform((texto) => new Date(`${texto}T00:00:00Z`));

// Dias corridos (contando fins de semana): prazo e tempo de serviço.
const dias = z
  .string({ error: MENSAGENS.preencha })
  .trim()
  .min(1, MENSAGENS.preencha)
  .regex(/^\d+$/, MENSAGENS.diasInvalidos)
  .transform(Number)
  .pipe(z.number().min(1, MENSAGENS.diasInvalidos).max(MAIOR_ID, MENSAGENS.diasInvalidos));

// Caixinhas de marcar: o formulário manda um valor por equipamento marcado.
const equipamentos = z
  .array(opcaoSelecionada, { error: MENSAGENS.semEquipamentos })
  .min(1, MENSAGENS.semEquipamentos)
  .transform((ids) => [...new Set(ids)]);

// O limite da coluna vale para as equipes juntas, contando a quebra de linha entre elas.
const LIMITE_EQUIPES = 150;
const equipes = z
  .array(z.string().transform(tratarLimpeza), { error: MENSAGENS.preencha })
  .min(1, MENSAGENS.preencha)
  .superRefine((lista, contexto) => {
    lista.forEach((equipe, indice) => {
      if (equipe !== "") return;
      // Com um campo só não há o que remover.
      const mensagem = lista.length === 1 ? MENSAGENS.preencha : MENSAGENS.equipeEmBranco;
      contexto.addIssue({ code: "custom", path: [indice], message: mensagem });
    });
  })
  .transform((lista) => lista.join(SEPARADOR_EQUIPES))
  .pipe(z.string().max(LIMITE_EQUIPES, MENSAGENS.equipesLongas(LIMITE_EQUIPES)));

// Formulário único da OS. Os campos chegam lado a lado e saem separados no que vai para cada tabela; o endereço
// padronizado (usado para não cadastrar o mesmo endereço duas vezes) é montado aqui.
export const esquemaOrdemServico = z
  .object({
    cpfCnpj,
    nome: textoObrigatorio(tratarLimpeza, 100),
    contato: textoOpcional(tratarLimpeza, 100),
    telefone: telefoneOpcional,
    email: emailOpcional,
    endereco: textoObrigatorio(tratarLimpeza, 100),
    bairro: textoObrigatorio(tratarLimpeza, 50),
    cidade: textoObrigatorio(tratarLimpeza, 100),
    uf,
    cep,
    tipoServicoId: opcaoSelecionada,
    equipamentos,
    equipe: equipes,
    dataInicio: data,
    prazoDias: dias,
    descricao: textoObrigatorio(tratarSoAsPontas),
    observacao: textoOpcional(tratarSoAsPontas),
  })
  .transform((dados) => {
    const endereco = { endereco: dados.endereco, bairro: dados.bairro, cidade: dados.cidade, uf: dados.uf, cep: dados.cep };
    return {
      cliente: { cpfCnpj: dados.cpfCnpj, nome: dados.nome, contato: dados.contato, telefone: dados.telefone, email: dados.email },
      endereco: { ...endereco, enderecoPadronizado: montarEnderecoPadronizado(endereco) },
      ordem: {
        tipoServicoId: dados.tipoServicoId,
        equipe: dados.equipe,
        dataInicio: dados.dataInicio,
        prazoDias: dados.prazoDias,
        descricao: dados.descricao,
        observacao: dados.observacao,
      },
      equipamentos: dados.equipamentos,
    };
  });

// Concluir e cancelar travam a OS para sempre: quem confirma digita o número dela.
function numeroDaOrdem(numero: number) {
  return z
    .string({ error: MENSAGENS.preencha })
    .trim()
    .min(1, MENSAGENS.preencha)
    .refine((texto) => /^\d+$/.test(texto) && Number(texto) === numero, MENSAGENS.numeroNaoConfere);
}

export function esquemaConclusao(numero: number) {
  return z.object({ numeroConfirmado: numeroDaOrdem(numero), tempoServicoDias: dias });
}

export function esquemaCancelamento(numero: number) {
  return z.object({ numeroConfirmado: numeroDaOrdem(numero) });
}
