import { expect, type Page } from "@playwright/test";
import type { ChaveTabelaOpcao } from "@/lib/listaTabelasOpcoes";

export async function salvarEConferir(page: Page, mensagem: string) {
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(mensagem, { exact: true })).toBeVisible();
}

export async function registrarOpcao(
  page: Page,
  tabela: ChaveTabelaOpcao,
  nome: string,
  pai?: { rotulo: string; opcao: string },
) {
  await page.goto(`/admin/opcoes/${tabela}/registrar`);
  if (pai) await page.getByLabel(pai.rotulo, { exact: true }).selectOption({ label: pai.opcao });
  await page.getByLabel("Nome", { exact: true }).fill(nome);
  await salvarEConferir(page, "Registro concluído.");
}
