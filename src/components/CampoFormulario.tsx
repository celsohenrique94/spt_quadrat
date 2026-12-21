// Campos dos formulários do Painel Admin.

import Link from "next/link";
import type { Ref } from "react";
import {
  AVISO_TABELA_VAZIA,
  caminhoTabelaOpcao,
  LISTA_TABELAS_OPCOES,
  type ChaveTabelaOpcao,
} from "@/lib/listaTabelasOpcoes";

const CLASSES_ENTRADA =
  "w-full px-3 py-2.5 text-base text-tinta bg-superficie border border-linha-forte rounded-md placeholder:text-exemplo focus:border-marca focus:outline-2 focus:-outline-offset-1 focus:outline-marca read-only:opacity-60 read-only:cursor-not-allowed";

const CLASSES_SELECAO =
  "w-full h-11 px-3 text-base text-tinta bg-superficie border border-linha-forte rounded-md focus:border-marca focus:outline-2 focus:-outline-offset-1 focus:outline-marca disabled:opacity-60 disabled:cursor-not-allowed";

// O "!" garante que a cor de erro vença a cor normal, que também está na lista de classes.
const CLASSES_COM_ERRO = "border-erro! focus:border-erro! focus:outline-erro!";

interface PropriedadesBaseCampo {
  id: string;
  rotulo: string;
  opcional?: boolean;
  ocupaLinhaInteira?: boolean;
}

// Usadas pelos formulários que gravam no banco: `nome` é a chave que o servidor recebe.
interface PropriedadesGravacao {
  nome?: string;
  erro?: string;
}

function idMensagemErro(id: string) {
  return `${id}-erro`;
}

function propriedadesAcessibilidadeErro(id: string, erro?: string) {
  return erro ? { "aria-invalid": true, "aria-describedby": idMensagemErro(id) } : {};
}

function MensagemErro({ id, erro }: { id: string; erro?: string }) {
  if (!erro) return null;
  return (
    <p id={idMensagemErro(id)} className="text-sm text-erro">
      {erro}
    </p>
  );
}

function RotuloCampo({ id, rotulo, opcional }: PropriedadesBaseCampo) {
  return (
    <label htmlFor={id} className="text-sm font-semibold text-tinta">
      {rotulo}
      {opcional && <span className="font-normal text-suave"> (opcional)</span>}
    </label>
  );
}

function classesContainer(ocupaLinhaInteira?: boolean) {
  return `flex flex-col gap-1.5 ${ocupaLinhaInteira ? "sm:col-span-2" : ""}`;
}

interface PropriedadesCampoTexto extends PropriedadesBaseCampo, PropriedadesGravacao {
  tipo?: "text" | "url" | "date";
  exemplo?: string;
  valorInicial?: string;
  // Texto controlado: quando outra parte da tela também muda o valor (ex.: o envio de imagem).
  valor?: string;
  aoMudar?: (valor: string) => void;
  // Ao sair do campo (ex.: buscar o cliente pelo CPF/CNPJ digitado).
  aoSair?: (valor: string) => void;
  // Só leitura, até outro campo ser preenchido. Diferente de desativado, o valor continua sendo enviado.
  bloqueado?: boolean;
  ref?: Ref<HTMLInputElement>;
}

export function CampoTexto({
  tipo = "text",
  exemplo,
  nome,
  erro,
  valorInicial,
  valor,
  aoMudar,
  aoSair,
  bloqueado,
  ref,
  ...propriedades
}: PropriedadesCampoTexto) {
  return (
    <div className={classesContainer(propriedades.ocupaLinhaInteira)}>
      <RotuloCampo {...propriedades} />
      <input
        ref={ref}
        id={propriedades.id}
        name={nome}
        type={tipo}
        placeholder={exemplo}
        defaultValue={valor === undefined ? valorInicial : undefined}
        value={valor}
        onChange={aoMudar && ((evento) => aoMudar(evento.target.value))}
        onBlur={aoSair && ((evento) => aoSair(evento.target.value))}
        readOnly={bloqueado}
        required={!propriedades.opcional}
        className={`${CLASSES_ENTRADA} ${erro ? CLASSES_COM_ERRO : ""}`}
        {...propriedadesAcessibilidadeErro(propriedades.id, erro)}
      />
      <MensagemErro id={propriedades.id} erro={erro} />
    </div>
  );
}

interface PropriedadesCampoAreaTexto extends PropriedadesBaseCampo, PropriedadesGravacao {
  exemplo?: string;
  valorInicial?: string;
}

export function CampoAreaTexto({
  exemplo,
  nome,
  erro,
  valorInicial,
  ...propriedades
}: PropriedadesCampoAreaTexto) {
  return (
    <div className={classesContainer(propriedades.ocupaLinhaInteira)}>
      <RotuloCampo {...propriedades} />
      <textarea
        id={propriedades.id}
        name={nome}
        rows={3}
        placeholder={exemplo}
        defaultValue={valorInicial}
        required={!propriedades.opcional}
        className={`${CLASSES_ENTRADA} ${erro ? CLASSES_COM_ERRO : ""}`}
        {...propriedadesAcessibilidadeErro(propriedades.id, erro)}
      />
      <MensagemErro id={propriedades.id} erro={erro} />
    </div>
  );
}

export interface OpcaoSelecao {
  valor: string;
  rotulo: string;
}

// Converte registros do banco ({ id, nome }) nas opções de um select.
export function paraOpcoesSelecao(registros: { id: number; nome: string }[]): OpcaoSelecao[] {
  return registros.map((registro) => ({ valor: String(registro.id), rotulo: registro.nome }));
}

interface PropriedadesCampoSelecao extends PropriedadesBaseCampo, PropriedadesGravacao {
  opcoes: (string | OpcaoSelecao)[];
  valorInicial?: string;
  // Seleção controlada: quando a escolha muda outra parte da tela (ex.: o Editar preenche o formulário).
  valor?: string;
  aoMudar?: (valor: string) => void;
  desativado?: boolean;
  // A tabela de onde vêm as opções: sem opções, o select fica bloqueado e um aviso traz o link para cadastrar.
  semCadastro?: SemCadastro;
}

export interface SemCadastro {
  tabela: ChaveTabelaOpcao;
  // Para quando a lista vem filtrada (ex.: "Nenhum equipamento cadastrado nesta categoria.").
  mensagem?: string;
}

// O link abre em outra aba para não perder o que já foi digitado no formulário.
export function AvisoSemCadastro({ id, tabela, mensagem = AVISO_TABELA_VAZIA[tabela] }: SemCadastro & { id: string }) {
  const titulo = LISTA_TABELAS_OPCOES.find((item) => item.chave === tabela)?.titulo;
  return (
    <p id={id} className="text-sm text-suave">
      {mensagem} Cadastre em{" "}
      <Link
        href={`${caminhoTabelaOpcao(tabela)}/registrar`}
        target="_blank"
        className="font-semibold text-marca underline"
      >
        Opções → {titulo}
      </Link>{" "}
      (abre em outra aba) e depois recarregue esta página.
    </p>
  );
}

export function CampoSelecao({
  opcoes,
  nome,
  erro,
  valorInicial,
  valor,
  aoMudar,
  desativado,
  semCadastro,
  ...propriedades
}: PropriedadesCampoSelecao) {
  // Bloqueado por outro motivo (ex.: o select anterior ainda vazio), o aviso não vale.
  const mostrarAviso = semCadastro !== undefined && opcoes.length === 0 && !desativado;
  const idAviso = `${propriedades.id}-aviso`;
  const descricoes = [erro && idMensagemErro(propriedades.id), mostrarAviso && idAviso].filter(Boolean);
  return (
    <div className={classesContainer(propriedades.ocupaLinhaInteira)}>
      <RotuloCampo {...propriedades} />
      <select
        id={propriedades.id}
        name={nome}
        defaultValue={valor === undefined ? valorInicial : undefined}
        value={valor}
        onChange={aoMudar && ((evento) => aoMudar(evento.target.value))}
        disabled={desativado || mostrarAviso}
        required={!propriedades.opcional}
        className={`${CLASSES_SELECAO} ${erro ? CLASSES_COM_ERRO : ""}`}
        {...propriedadesAcessibilidadeErro(propriedades.id, erro)}
        aria-describedby={descricoes.join(" ") || undefined}
      >
        <option value="">Selecione</option>
        {opcoes.map((opcao) => {
          const { valor: valorOpcao, rotulo } =
            typeof opcao === "string" ? { valor: opcao, rotulo: opcao } : opcao;
          return (
            <option key={valorOpcao} value={valorOpcao}>
              {rotulo}
            </option>
          );
        })}
      </select>
      {mostrarAviso && <AvisoSemCadastro id={idAviso} {...semCadastro} />}
      <MensagemErro id={propriedades.id} erro={erro} />
    </div>
  );
}
