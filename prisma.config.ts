import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// O Prisma 7 não lê o .env sozinho; o Next.js lê por conta própria no site. Na Vercel não existe .env (as
// chaves ficam no painel dela), e lá o Prisma só gera o código (prisma generate), sem usar o banco.
if (existsSync(".env")) process.loadEnvFile();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Conexão direta (session pooler): usada pelos comandos do Prisma, como as migrations. Fica só no .env do
    // computador de desenvolvimento, nunca na Vercel.
    url: process.env.DIRECT_URL,
  },
});
