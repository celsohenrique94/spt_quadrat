import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// As chaves do banco de testes e do usuário de teste vêm do .env.
if (existsSync(".env")) process.loadEnvFile();

const PORTA = 3100;
const ENDERECO = `http://localhost:${PORTA}`;

export default defineConfig({
  testDir: "./e2e",
  // Todos os testes usam o mesmo banco de testes: um de cada vez, na ordem.
  workers: 1,
  fullyParallel: false,
  reporter: [["list"], ["html", { open: "never" }]],
  // Limpa o banco de testes e grava o marcador antes de o servidor subir (o build lê o banco).
  globalSetup: "./e2e/prepararAmbiente.ts",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: ENDERECO,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "conferencia",
      testMatch: /conferirAmbiente\.ts$/,
      // Servidor no projeto (e não na configuração geral) para subir só depois do globalSetup.
      webServer: {
        command: `npm run build && npx next start -p ${PORTA}`,
        url: ENDERECO,
        reuseExistingServer: false,
        timeout: 300_000,
        // O site aponta para o banco de testes. O Next não troca variáveis já definidas pelo .env.
        env: {
          DATABASE_URL: process.env.DATABASE_URL_TESTES ?? "",
          DIRECT_URL: process.env.DIRECT_URL_TESTES ?? "",
        },
      },
    },
    {
      name: "fluxos",
      testMatch: /\.e2e\.ts$/,
      // Só roda se a conferência provar que o site está usando o banco de testes.
      dependencies: ["conferencia"],
    },
  ],
});
