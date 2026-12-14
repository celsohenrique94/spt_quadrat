import { clerk } from "@clerk/testing/playwright";
import { expect, test } from "@playwright/test";
import { ARQUIVO_LOGIN_ADMIN, MARCADOR_BANCO_TESTES } from "./dadosIniciais";

test("o site está lendo o banco de testes", async ({ page }) => {
  await page.goto("/manual-campo");

  await expect(page.getByText(MARCADOR_BANCO_TESTES.descricao)).toBeVisible();
});

test("entra no painel e guarda a sessão para os fluxos do admin", async ({ page }) => {
  await page.goto("/");
  // Login direto pelo e-mail (token do Clerk), sem a tela de login: ela tem um teste próprio.
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_USERNAME! });
  await page.goto("/admin");

  await expect(page).toHaveURL(/\/admin$/);
  await page.context().storageState({ path: ARQUIVO_LOGIN_ADMIN });
});
