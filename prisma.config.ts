import { defineConfig, env } from "prisma/config";

// O Prisma 7 não lê o .env sozinho; o Next.js lê por conta própria no site.
process.loadEnvFile();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Conexão direta (session pooler): usada pelos comandos do Prisma, como as migrations.
    url: env("DIRECT_URL"),
  },
});
