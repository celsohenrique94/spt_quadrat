import { expect, test } from "@playwright/test";
import { MARCADOR_BANCO_TESTES } from "./dadosIniciais";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test("no celular, o menu abre como gaveta, leva à página e fecha", async ({ page }) => {
  await page.goto("/");
  const botaoMenu = page.getByRole("button", { name: "Abrir menu de navegação" });
  const menu = page.getByRole("navigation", { name: "Navegação principal" });

  await botaoMenu.click();
  await expect(page.getByRole("button", { name: "Fechar menu de navegação" })).toHaveAttribute("aria-expanded", "true");
  await menu.getByRole("link", { name: "Templates e Materiais" }).click();

  await expect(page).toHaveURL(/\/manual-desenho\/templates$/);
  await expect(page.getByRole("heading", { level: 1, name: "Templates e Materiais" })).toBeVisible();
  await expect(botaoMenu).toHaveAttribute("aria-expanded", "false");

  await botaoMenu.click();
  await page.keyboard.press("Escape");
  await expect(botaoMenu).toHaveAttribute("aria-expanded", "false");
});

test("no celular, o item aberto vai para o endereço e o Voltar do aparelho retorna à lista", async ({ page }) => {
  await page.goto("/manual-campo");
  const lista = page.getByRole("list", { name: "Resultados" });
  const tituloDetalhe = page.getByRole("article").getByRole("heading", { name: MARCADOR_BANCO_TESTES.nome });

  await lista.getByRole("button", { name: new RegExp(MARCADOR_BANCO_TESTES.nome) }).click();
  await expect(page).toHaveURL(new RegExp(`\\?item=${MARCADOR_BANCO_TESTES.slug}$`));
  await expect(tituloDetalhe).toBeVisible();
  await expect(lista).toBeHidden();

  await page.goBack();
  await expect(page).toHaveURL(/\/manual-campo$/);
  await expect(lista).toBeVisible();
  await expect(tituloDetalhe).toBeHidden();

  // Vindo por um link, o detalhe já abre, e "Voltar à lista" fica na página.
  await page.goto(`/manual-campo?item=${MARCADOR_BANCO_TESTES.slug}`);
  await expect(tituloDetalhe).toBeVisible();
  await page.getByRole("button", { name: "Voltar à lista" }).click();
  await expect(page).toHaveURL(/\/manual-campo$/);
  await expect(lista).toBeVisible();
});
