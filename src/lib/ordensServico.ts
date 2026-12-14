import { z } from "zod";
import type { SituacaoOrdemServico } from "@/generated/prisma/client";
import { ordemAlfabetica } from "@/lib/ordemAlfabetica";
import { removerAcentos, tratarLimpeza } from "@/lib/tratamentoTexto";

// Regras das ordens de serviço que não dependem do banco nem da tela (docs/banco-de-dados.md, seção 5).

export const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
  "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export const ROTULOS_SITUACAO: Record<SituacaoOrdemServico, string> = {
  EM_ANDAMENTO: "Em andamento",
  CONCLUIDA: "Concluída",
  CANCELADA: "Cancelada",
};

// Cada equipe da OS é digitada num campo, e todas ficam na mesma coluna do banco, uma por linha (o campo não
// aceita quebra de linha digitada).
export const SEPARADOR_EQUIPES = "\n";

// Concluída e Cancelada são estados finais: a OS não pode mais ser editada nem voltar para Em andamento.
export function situacaoPermiteEdicao(situacao: SituacaoOrdemServico) {
  return situacao === "EM_ANDAMENTO";
}

interface DadosEndereco {
  endereco: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
}

// Mesmo endereço escrito com outras maiúsculas, acentos ou espaços dá o mesmo resultado; a coluna é UNIQUE.
export function montarEnderecoPadronizado({ endereco, bairro, cidade, uf, cep }: DadosEndereco) {
  return [endereco, bairro, cidade, uf, cep]
    .map((parte) => removerAcentos(tratarLimpeza(parte)).toLowerCase())
    .join("|");
}

// Data-limite do serviço: data de início + prazo em dias corridos.
export function calcularDataPrazo(dataInicio: Date, prazoDias: number) {
  const dataPrazo = new Date(dataInicio);
  dataPrazo.setUTCDate(dataPrazo.getUTCDate() + prazoDias);
  return dataPrazo;
}

// Quantos dias antes ou depois do prazo o serviço terminou.
export function compararComPrazo(tempoServicoDias: number, prazoDias: number) {
  const diferenca = prazoDias - tempoServicoDias;
  if (diferenca === 0) return "no prazo";
  const dias = Math.abs(diferenca) === 1 ? "1 dia" : `${Math.abs(diferenca)} dias`;
  return diferenca > 0 ? `${dias} antes do prazo` : `${dias} depois do prazo`;
}

// ---------- Formatação para a tela (o banco guarda só números e letras) ----------

export function formatarCpfCnpj(documento: string) {
  if (documento.length === 11) return documento.replace(/^(.{3})(.{3})(.{3})(.{2})$/, "$1.$2.$3-$4");
  if (documento.length === 14) return documento.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, "$1.$2.$3/$4-$5");
  return documento;
}

export function formatarTelefone(telefone: string) {
  return telefone.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
}

export function formatarCep(cep: string) {
  return cep.replace(/^(\d{5})(\d{3})$/, "$1-$2");
}

// As datas da OS são só o dia, guardado à meia-noite em UTC: o fuso de quem vê não pode mudar o dia.
export function formatarData(data: Date) {
  return data.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

// "AAAA-MM-DD" (campo de data do navegador e cópia final) → data à meia-noite em UTC.
export function lerDataIso(texto: string) {
  return new Date(`${texto}T00:00:00Z`);
}

// ---------- Cópia final (coluna JSONB) ----------

export const esquemaCopiaFinal = z.object({
  numero: z.number().int(),
  situacao: z.enum(["CONCLUIDA", "CANCELADA"]),
  dataInicio: z.iso.date(),
  prazoDias: z.number().int(),
  tempoServicoDias: z.number().int().nullable(),
  equipe: z.string(),
  descricao: z.string(),
  observacao: z.string().nullable(),
  cliente: z.object({
    cpfCnpj: z.string(),
    nome: z.string(),
    contato: z.string().nullable(),
    telefone: z.string().nullable(),
    email: z.string().nullable(),
  }),
  endereco: z.object({ endereco: z.string(), bairro: z.string(), cidade: z.string(), uf: z.string(), cep: z.string() }),
  tipoServico: z.string(),
  equipamentos: z.array(z.string()),
});

export type CopiaFinalOrdemServico = z.infer<typeof esquemaCopiaFinal>;

// A OS como o banco a devolve, com o cliente, o endereço, o tipo de serviço e os equipamentos.
interface OrdemServicoCompleta {
  id: number;
  dataInicio: Date;
  prazoDias: number;
  equipe: string;
  descricao: string;
  observacao: string | null;
  cliente: CopiaFinalOrdemServico["cliente"];
  endereco: CopiaFinalOrdemServico["endereco"];
  tipoServico: { nome: string };
  equipamentos: { categoriaEquipamento: { nome: string } }[];
}

type Finalizacao =
  | { situacao: "CONCLUIDA"; tempoServicoDias: number }
  | { situacao: "CANCELADA"; tempoServicoDias?: undefined };

// Fotografia da OS no momento em que é finalizada: a partir daí, mudanças no cliente ou nos nomes do tipo de serviço
// e dos equipamentos não a alteram.
export function montarCopiaFinal(ordem: OrdemServicoCompleta, finalizacao: Finalizacao): CopiaFinalOrdemServico {
  const { cliente, endereco } = ordem;
  return {
    numero: ordem.id,
    situacao: finalizacao.situacao,
    dataInicio: ordem.dataInicio.toISOString().slice(0, 10),
    prazoDias: ordem.prazoDias,
    tempoServicoDias: finalizacao.tempoServicoDias ?? null,
    equipe: ordem.equipe,
    descricao: ordem.descricao,
    observacao: ordem.observacao,
    cliente: {
      cpfCnpj: cliente.cpfCnpj,
      nome: cliente.nome,
      contato: cliente.contato,
      telefone: cliente.telefone,
      email: cliente.email,
    },
    endereco: { endereco: endereco.endereco, bairro: endereco.bairro, cidade: endereco.cidade, uf: endereco.uf, cep: endereco.cep },
    tipoServico: ordem.tipoServico.nome,
    equipamentos: ordem.equipamentos
      .map(({ categoriaEquipamento }) => categoriaEquipamento.nome)
      .toSorted((primeiro, segundo) => ordemAlfabetica.compare(primeiro, segundo)),
  };
}

// O banco só garante que a cópia é um objeto JSON; o formato é conferido antes de mostrar. null: cópia com formato
// inesperado (a tela avisa em vez de quebrar).
export function lerCopiaFinal(copia: unknown): CopiaFinalOrdemServico | null {
  const resultado = esquemaCopiaFinal.safeParse(copia);
  return resultado.success ? resultado.data : null;
}
