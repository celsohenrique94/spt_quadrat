import { z } from "zod";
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
};

// A tela mostra uma mensagem por campo: fica a primeira encontrada.
export function errosPorCampo(erro: z.ZodError) {
  const erros: Record<string, string> = {};
  for (const problema of erro.issues) {
    erros[problema.path.join(".")] ??= problema.message;
  }
  return erros;
}

// Os ids do banco são SMALLINT.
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
