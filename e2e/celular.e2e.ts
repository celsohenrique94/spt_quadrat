import { expect, test } from "@playwright/test";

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
