import { Prisma } from "@/generated/prisma/client";

export const CODIGOS_PRISMA = {
  valorRepetido: "P2002",
  ligacaoInexistente: "P2003",
  registroInexistente: "P2025",
};

export function codigoErroPrisma(erro: unknown) {
  return erro instanceof Prisma.PrismaClientKnownRequestError ? erro.code : undefined;
}

// Nome da constraint recusada (ex.: "fk_templates_materiais_contrato"), como o adaptador do
// PostgreSQL informa no Prisma 7. Serve para apontar o erro no campo certo do formulário.
export function constraintRecusada(erro: unknown) {
  if (!(erro instanceof Prisma.PrismaClientKnownRequestError)) return undefined;
  const causa = (erro.meta?.driverAdapterError as { cause?: { constraint?: { index?: unknown } } } | undefined)
    ?.cause;
  const nome = causa?.constraint?.index;
  return typeof nome === "string" ? nome : undefined;
}
