import { expect, test } from "@playwright/test";
import { registrarOpcao, salvarEConferir } from "./auxiliares";
import { ARQUIVO_LOGIN_ADMIN } from "./dadosIniciais";

test.use({ storageState: ARQUIVO_LOGIN_ADMIN });

test("tipos de serviço: registrar em Título, recusar repetido e editar", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("link", { name: "Tipos de serviço" })).toHaveAttribute("href", "/admin/opcoes/tipos-servico");

  await registrarOpcao(page, "tipos-servico", " locação  de obras ");

  const nome = page.getByLabel("Nome", { exact: true });
  await nome.fill("LOCAÇÃO DE OBRAS");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText('Já existe "LOCAÇÃO DE OBRAS".')).toHaveClass(/text-erro/);

  await page.goto("/admin/opcoes/tipos-servico/editar");
  await page.getByLabel("Opção cadastrada").selectOption({ label: "Locação De Obras" });
  await nome.fill("georreferenciamento");
  await salvarEConferir(page, "Edição concluída.");
  await expect(page.getByLabel("Opção cadastrada").locator("option")).toContainText(["Georreferenciamento"]);
});
