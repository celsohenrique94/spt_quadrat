import { expect, test, type Page } from "@playwright/test";
import { registrarOpcao } from "./auxiliares";
import { ARQUIVO_LOGIN_ADMIN } from "./dadosIniciais";

test.use({ storageState: ARQUIVO_LOGIN_ADMIN });
// Os testes seguem a vida das mesmas OS (nº 1 e nº 2): um depende do anterior, na ordem.
test.describe.configure({ mode: "serial" });

// Salvar grava cliente, endereço, OS e equipamentos numa transação e, no Registrar, ainda abre a página da OS:
// com a rede lenta, os 5 segundos padrão já não bastaram.
const ESPERA_GRAVACAO = { timeout: 15_000 };

const CLIENTE = { cpfFormatado: "529.982.247-25", cpfLimpo: "52998224725", nome: "João da Silva" };

interface DadosOrdem {
  endereco: string;
  equipamentos: string[];
  equipe: string;
  prazoDias: string;
}

// Preenche tudo o que não é do cliente.
async function preencherOrdem(page: Page, dados: DadosOrdem) {
  await page.getByLabel("Endereço", { exact: true }).fill(dados.endereco);
  await page.getByLabel("Bairro / localidade").fill("Centro");
  await page.getByLabel("Cidade", { exact: true }).fill("Curitiba");
  await page.getByLabel("UF", { exact: true }).selectOption("PR");
  await page.getByLabel("CEP", { exact: true }).fill("80020-000");
  await page.getByLabel("Tipo de serviço").selectOption({ label: "Levantamento Planialtimétrico" });
  for (const equipamento of dados.equipamentos) {
    await page.getByLabel("Equipamento", { exact: true }).selectOption({ label: equipamento });
    await page.getByRole("button", { name: "+ Adicionar equipamento" }).click();
  }
  await page.getByLabel("Equipe 1", { exact: true }).fill(dados.equipe);
  await page.getByLabel("Data de início").fill("2026-12-14");
  await page.getByLabel("Prazo (dias corridos)").fill(dados.prazoDias);
  await page.getByLabel("Descrição", { exact: true }).fill("Levantamento do lote 4.");
}

function valorNaFolha(page: Page, rotulo: string) {
  return page.locator("dt", { hasText: new RegExp(`^${rotulo}$`) }).locator("xpath=following-sibling::dd");
}

test("registrar: opções da OS, erros no formulário e a OS nova abre com o número", async ({ page }) => {
  await registrarOpcao(page, "tipos-servico", "levantamento planialtimétrico");
  await registrarOpcao(page, "categorias-equipamento", "GNSS");
  await registrarOpcao(page, "categorias-equipamento", "Estação Total");

  await page.goto("/admin");
  await expect(page.getByRole("link", { name: "Ordens de serviço", exact: true })).toHaveAttribute("href", "/admin/ordens-servico");
  await page.goto("/admin/ordens-servico");
  await expect(page.getByText("Nenhuma OS registrada ainda.")).toBeVisible();

  await page.getByRole("link", { name: "Nova OS" }).click();
  await expect(page).toHaveURL(/\/admin\/ordens-servico\/registrar$/);
  // Enviar vazio mostra os erros e não cria nada.
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Adicione pelo menos um equipamento.")).toBeVisible(ESPERA_GRAVACAO);
  await expect(page.getByLabel("CPF ou CNPJ", { exact: true })).toHaveAttribute("aria-invalid", "true");

  await page.getByLabel("CPF ou CNPJ", { exact: true }).fill(CLIENTE.cpfFormatado);
  await page.getByLabel("Nome ou razão social").fill(CLIENTE.nome);
  await page.getByLabel("Telefone (opcional)").fill("(41) 3333-4444");
  await preencherOrdem(page, {
    endereco: "Rua XV de Novembro, 100",
    equipamentos: ["GNSS", "Estação Total"],
    equipe: "João e Pedro",
    prazoDias: "20",
  });
  await expect(page.getByText("Data-limite: 03/01/2027")).toBeVisible();
  await page.getByRole("button", { name: "Salvar" }).click();

  await expect(page).toHaveURL(/\/admin\/ordens-servico\/1$/, ESPERA_GRAVACAO);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ordem de serviço nº 1");
  await expect(page.getByText("Em andamento", { exact: true })).toBeVisible();
  await expect(valorNaFolha(page, "CPF ou CNPJ")).toHaveText(CLIENTE.cpfFormatado);
  await expect(valorNaFolha(page, "Telefone")).toHaveText("(41) 3333-4444");
  await expect(valorNaFolha(page, "Tipo de serviço")).toHaveText("Levantamento Planialtimétrico");
  await expect(valorNaFolha(page, "Equipamentos").getByRole("listitem")).toHaveText(["Estação Total", "GNSS"]);
  await expect(valorNaFolha(page, "Data-limite")).toHaveText("03/01/2027");
});

test("segunda OS do mesmo cliente: os dados vêm preenchidos pelo CPF e o cadastro dele é atualizado", async ({ page }) => {
  await page.goto("/admin/ordens-servico/registrar");
  const cpfCnpj = page.getByLabel("CPF ou CNPJ", { exact: true });
  await cpfCnpj.fill(CLIENTE.cpfLimpo);
  await cpfCnpj.blur();

  await expect(page.getByText(/Cliente já cadastrado/)).toBeVisible(ESPERA_GRAVACAO);
  await expect(page.getByLabel("Nome ou razão social")).toHaveValue(CLIENTE.nome);
  await expect(page.getByLabel("Telefone (opcional)")).toHaveValue("(41) 3333-4444");

  await page.getByLabel("Telefone (opcional)").fill("(41) 99999-8888");
  await preencherOrdem(page, {
    endereco: "Avenida Sete de Setembro, 2000",
    equipamentos: ["GNSS"],
    equipe: "Ana",
    prazoDias: "10",
  });
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page).toHaveURL(/\/admin\/ordens-servico\/2$/, ESPERA_GRAVACAO);

  // A OS 1 está em andamento: mostra os dados atuais do cliente, já com o telefone novo.
  await page.goto("/admin/ordens-servico/1");
  await expect(valorNaFolha(page, "Telefone")).toHaveText("(41) 99999-8888");
  await expect(valorNaFolha(page, "Endereço")).toHaveText("Rua XV de Novembro, 100");
});

test("editar a OS em andamento: o formulário vem preenchido e a folha mostra a mudança", async ({ page }) => {
  await page.goto("/admin/ordens-servico/1");
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/ordens-servico\/1\/editar$/);

  await expect(page.getByLabel("CPF ou CNPJ", { exact: true })).toHaveValue(CLIENTE.cpfFormatado);
  await expect(page.getByLabel("Equipe 1", { exact: true })).toHaveValue("João e Pedro");
  const adicionados = page.getByRole("list", { name: "Equipamentos adicionados" }).getByRole("listitem");
  await expect(adicionados).toContainText(["Estação Total", "GNSS"]);
  await page.getByLabel("Equipe 1", { exact: true }).fill("João, Pedro e Ana");
  await page.getByRole("button", { name: "+ Adicionar equipe" }).click();
  await page.getByLabel("Equipe 2", { exact: true }).fill("Paulo e Carla");
  await page.getByRole("button", { name: "Remover Estação Total" }).click();
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Edição concluída.", { exact: true })).toBeVisible(ESPERA_GRAVACAO);

  await page.goto("/admin/ordens-servico/1");
  await expect(valorNaFolha(page, "Equipe").getByRole("listitem")).toHaveText(["João, Pedro e Ana", "Paulo e Carla"]);
  await expect(valorNaFolha(page, "Equipamentos").getByRole("listitem")).toHaveText(["GNSS"]);
});

test("concluir: só confirma com o número da OS, e a OS concluída fica travada", async ({ page }) => {
  await page.goto("/admin/ordens-servico/1");
  await page.getByRole("button", { name: "Concluir", exact: true }).click();
  const janela = page.getByRole("dialog", { name: "Concluir a OS nº 1" });
  const confirmar = janela.getByRole("button", { name: "Concluir OS" });

  // Voltar fecha sem gravar.
  await janela.getByRole("button", { name: "Voltar" }).click();
  await expect(janela).toBeHidden();
  await page.getByRole("button", { name: "Concluir", exact: true }).click();

  await janela.getByLabel("Tempo de serviço (dias corridos)").fill("15");
  await janela.getByLabel("Digite 1 para confirmar").fill("2");
  await expect(confirmar).toBeDisabled();
  await janela.getByLabel("Digite 1 para confirmar").fill("1");
  await expect(confirmar).toBeEnabled();
  await confirmar.click();

  await expect(page.getByText("Concluída", { exact: true })).toBeVisible(ESPERA_GRAVACAO);
  await expect(valorNaFolha(page, "Tempo de serviço")).toHaveText("15 dias (5 dias antes do prazo)");
  await expect(page.getByRole("button", { name: "Imprimir" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Editar", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Concluir", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cancelar OS" })).toHaveCount(0);

  // Mesmo indo direto ao endereço, a edição não abre.
  await page.goto("/admin/ordens-servico/1/editar");
  await expect(page.getByText("Esta OS já foi concluída ou cancelada e não pode mais ser alterada.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Salvar" })).toHaveCount(0);
});

test("cancelar: a OS concluída guarda os dados do cliente da época, e a cancelada fica travada", async ({ page }) => {
  // Muda o nome do cliente pela OS 2, que ainda está em andamento.
  await page.goto("/admin/ordens-servico/2/editar");
  await page.getByLabel("Nome ou razão social").fill("João da Silva Topografia");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Edição concluída.", { exact: true })).toBeVisible(ESPERA_GRAVACAO);

  await page.goto("/admin/ordens-servico/1");
  await expect(valorNaFolha(page, "Nome ou razão social")).toHaveText(CLIENTE.nome);

  await page.goto("/admin/ordens-servico/2");
  await expect(valorNaFolha(page, "Nome ou razão social")).toHaveText("João da Silva Topografia");
  await page.getByRole("button", { name: "Cancelar OS" }).click();
  const janela = page.getByRole("dialog", { name: "Cancelar a OS nº 2" });
  await expect(janela.getByLabel(/Tempo de serviço/)).toHaveCount(0);
  await janela.getByLabel("Digite 2 para confirmar").fill("2");
  await janela.getByRole("button", { name: "Cancelar OS" }).click();

  await expect(page.getByText("Cancelada", { exact: true })).toBeVisible(ESPERA_GRAVACAO);
  await expect(page.getByRole("link", { name: "Editar", exact: true })).toHaveCount(0);
  await expect(valorNaFolha(page, "Tempo de serviço")).toHaveCount(0);
});

test("lista: da mais nova para a mais antiga, com filtros por número, CPF/CNPJ e situação", async ({ page }) => {
  await page.goto("/admin/ordens-servico");
  const abrir = page.getByRole("link", { name: /Abrir a OS/ });
  await expect(abrir).toHaveText(["Abrir", "Abrir"]);
  await expect(abrir.first()).toHaveAttribute("href", "/admin/ordens-servico/2");

  await page.getByLabel("Número da OS").fill("1");
  await expect(abrir).toHaveCount(1);
  await expect(abrir).toHaveAttribute("href", "/admin/ordens-servico/1");
  await page.getByLabel("Número da OS").fill("");

  await page.getByLabel("CPF ou CNPJ do cliente").fill("529.982");
  await expect(abrir).toHaveCount(2);
  await page.getByLabel("CPF ou CNPJ do cliente").fill("11.222.333/0001-81");
  await expect(page.getByText("Nenhuma OS encontrada com esses filtros.")).toBeVisible();
  await page.getByLabel("CPF ou CNPJ do cliente").fill("");

  await page.getByLabel("Situação").selectOption({ label: "Cancelada" });
  await expect(abrir).toHaveCount(1);
  await expect(abrir).toHaveAttribute("href", "/admin/ordens-servico/2");
  await page.getByLabel("Situação").selectOption({ label: "Em andamento" });
  await expect(page.getByText("Nenhuma OS encontrada com esses filtros.")).toBeVisible();

  await page.getByLabel("Situação").selectOption({ label: "Concluída" });
  await abrir.click();
  await expect(page).toHaveURL(/\/admin\/ordens-servico\/1$/);
});

test("lista: cabe na moldura em qualquer largura de tela, sem cortar o botão Abrir", async ({ page }) => {
  await page.goto("/admin/ordens-servico");
  await expect(page.getByRole("link", { name: "Abrir a OS nº 2" })).toBeVisible();
  // A moldura corta o que passa dela, e o Playwright considera visível um botão cortado: por isso a medida.
  const sobraForaDaMoldura = () =>
    page.locator("table").evaluate((tabela) => tabela.parentElement!.scrollWidth - tabela.parentElement!.clientWidth);

  for (const largura of [360, 640, 768, 1024, 1180, 1280]) {
    await page.setViewportSize({ width: largura, height: 900 });
    await expect.poll(sobraForaDaMoldura, `largura de ${largura} px`).toBe(0);
  }
});
