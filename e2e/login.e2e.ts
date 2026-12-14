import { setupClerkTestingToken } from "@clerk/testing/playwright";
import { expect, test } from "@playwright/test";

const CODIGO_VERIFICACAO_TESTE = "424242";

test("entra no painel pela tela de login, com e-mail e senha", async ({ page }) => {
  await setupClerkTestingToken({ page });
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/entrar/);

  await page.locator('input[name="identifier"]').fill(process.env.E2E_CLERK_USER_USERNAME!);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.locator('input[name="password"]').fill(process.env.E2E_CLERK_USER_PASSWORD!);
  // Num navegador novo, o Clerk pode pedir o código enviado por e-mail (nos e-mails de teste, +clerk_test,
  // é sempre 424242). Digitar antes de o envio terminar é recusado, então o teste espera o envio.
  const envioDoCodigo = page
    .waitForResponse((resposta) => /\/prepare_(first|second)_factor/.test(resposta.url()) && resposta.ok())
    .catch(() => undefined);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();

  await page.waitForURL((endereco) => endereco.pathname === "/admin" || endereco.hash.includes("client-trust"));
  if (page.url().includes("client-trust")) {
    await envioDoCodigo;
    await page.locator("input").first().click();
    await page.keyboard.type(CODIGO_VERIFICACAO_TESTE);
  }

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("link", { name: "Painel Admin" })).toBeVisible();
});
