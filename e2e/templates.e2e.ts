import { expect, test } from "@playwright/test";
import { registrarOpcao, salvarEConferir } from "./auxiliares";
import { ARQUIVO_LOGIN_ADMIN } from "./dadosIniciais";

test.use({ storageState: ARQUIVO_LOGIN_ADMIN });

test("template: as opções aparecem no cadastro, e registrar e editar aparecem na consulta", async ({ page }) => {
  await registrarOpcao(page, "contratos", "ippuc");
  await registrarOpcao(page, "atividades", "Levantamento Cadastral");
  await registrarOpcao(page, "tipos-arquivo", "dwt");

  await page.goto("/admin/templates/registrar");
  await page.getByLabel("Título", { exact: true }).fill("Template Levantamento Cadastral");
  await page.getByLabel("Contrato", { exact: true }).selectOption({ label: "IPPUC" });
  await page.getByLabel("Atividade", { exact: true }).selectOption({ label: "Levantamento Cadastral" });
  await page.getByLabel("Tipo de arquivo", { exact: true }).selectOption({ label: "DWT" });
  await page.getByLabel("Versão", { exact: true }).fill("2026");
  await page.getByLabel("Link de download (Google Drive)").fill("https://drive.google.com/file/d/e2e-template/view");
  await page.getByLabel("Descrição", { exact: true }).fill("Modelo padrão para levantamentos cadastrais.");
  await salvarEConferir(page, "Registro concluído.");

  // O Salvar renova a página de consulta na hora, mesmo com o cache de 1 hora.
  await page.goto("/manual-desenho/templates");
  const tabela = page.getByRole("table");
  await expect(tabela).toContainText("Template Levantamento Cadastral");
  await expect(tabela).toContainText("IPPUC");

  await page.goto("/admin/templates/editar");
  await page.getByLabel("Template cadastrado").selectOption({ label: "Template Levantamento Cadastral" });
  await page.getByLabel("Título", { exact: true }).fill("Template Cadastral Revisado");
  await salvarEConferir(page, "Edição concluída.");

  await page.goto("/manual-desenho/templates");
  await expect(tabela).toContainText("Template Cadastral Revisado");
  await expect(tabela).not.toContainText("Template Levantamento Cadastral");
});
