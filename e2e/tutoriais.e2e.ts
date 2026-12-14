import { expect, test } from "@playwright/test";
import { registrarOpcao, salvarEConferir } from "./auxiliares";
import { ARQUIVO_LOGIN_ADMIN } from "./dadosIniciais";

test.use({ storageState: ARQUIVO_LOGIN_ADMIN });

test("tutorial com passos: adicionar e remover passos, e o tutorial aparece na página do Civil 3D", async ({ page }) => {
  // A página Civil 3D mostra o software com slug "civil-3d", que vem deste nome.
  await registrarOpcao(page, "softwares", "Civil 3D");
  await registrarOpcao(page, "categorias-tutorial", "Superfícies", { rotulo: "Software", opcao: "Civil 3D" });

  await page.goto("/admin/tutoriais/registrar");
  await page.getByLabel("Software", { exact: true }).selectOption({ label: "Civil 3D" });
  await page.getByLabel("Categoria", { exact: true }).selectOption({ label: "Superfícies" });
  await page.locator("#tutorial-rotulo").fill("SUP");
  await page.locator("#tutorial-titulo").fill("Criar superfície a partir de pontos");
  await page.locator("#tutorial-descricao").fill("Como gerar a superfície do terreno.");

  await page.getByLabel("Passo 1", { exact: true }).fill("Abrir o Prospector.");
  await page.getByRole("button", { name: "+ Adicionar passo" }).click();
  await page.getByLabel("Passo 2", { exact: true }).fill("Passo que será removido.");
  await page.getByRole("button", { name: "+ Adicionar passo" }).click();
  await page.getByLabel("Passo 3", { exact: true }).fill("Criar a superfície pelos pontos.");
  await page.getByRole("button", { name: "Remover passo 2" }).click();
  // O passo de baixo sobe e passa a ser o 2.
  await expect(page.getByLabel("Passo 2", { exact: true })).toHaveValue("Criar a superfície pelos pontos.");
  await salvarEConferir(page, "Registro concluído.");

  await page.goto("/manual-desenho");
  const detalhe = page.locator("article");
  await expect(detalhe.getByRole("heading", { name: "Criar superfície a partir de pontos" })).toBeVisible();
  const passos = detalhe.getByRole("listitem");
  // Cada passo também tem o número na bolinha: confere o fim do texto.
  await expect(passos).toHaveText([/Abrir o Prospector\.$/, /Criar a superfície pelos pontos\.$/]);

  // O tutorial é do Civil 3D: o ClickUp continua vazio.
  await page.goto("/manual-desenho/clickup");
  await expect(page.getByText("Nenhum tutorial cadastrado ainda.")).toBeVisible();
});
