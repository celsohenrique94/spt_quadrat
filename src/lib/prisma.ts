import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Conexão do site (transaction pooler, DATABASE_URL).
function criarPrismaClient() {
  const adaptador = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter: adaptador });
}

// Em desenvolvimento o Next recarrega os módulos a cada alteração; guardar o cliente
// no globalThis evita abrir uma conexão nova a cada recarga.
const globalParaPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalParaPrisma.prisma ?? criarPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalParaPrisma.prisma = prisma;
}
