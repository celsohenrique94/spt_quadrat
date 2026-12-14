import { expect, test } from "@playwright/test";
import { salvarEConferir } from "./auxiliares";
import { ARQUIVO_LOGIN_ADMIN } from "./dadosIniciais";

test.use({ storageState: ARQUIVO_LOGIN_ADMIN });

test.describe("erros no formulário", () => {
  test("campo vazio e nome repetido mostram o aviso em vermelho no campo e mantêm o digitado", async ({ page }) => {
    await page.goto("/admin/opcoes/contratos/registrar");
    const nome = page.getByLabel("Nome", { exact: true });

    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Preencha este campo.")).toHaveClass(/text-erro/);

    await nome.fill("pmc");
    await salvarEConferir(page, "Registro concluído.");

    await nome.fill("pmc");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText('Já existe "PMC".')).toHaveClass(/text-erro/);
    await expect(nome).toHaveValue("pmc");
  });

  test("mostra todos os erros de uma vez e mantém o que já foi preenchido", async ({ page }) => {
    await page.goto("/admin/templates/registrar");
    await page.getByLabel("Título", { exact: true }).fill("Template Incompleto");
    await page.getByLabel("Link de download (Google Drive)").fill("isso não é um link");

    await page.getByRole("button", { name: "Salvar" }).click();

    await expect(page.getByText("Selecione uma opção.")).toHaveCount(3);
    await expect(page.getByText("Preencha este campo.")).toHaveCount(2);
    await expect(page.getByLabel("Título", { exact: true })).toHaveValue("Template Incompleto");
    await expect(page.getByText("Registro concluído.")).toHaveCount(0);
  });
});
