import { expect, test } from "@playwright/test";
import { MARCADOR_BANCO_TESTES } from "./dadosIniciais";

const PAGINAS_CONSULTA = [
  ["/", "Sistema de Padronização Topográfica"],
  ["/manual-campo", "Códigos e Elementos"],
  ["/manual-campo/equipamentos", "Equipamentos e Procedimentos"],
  ["/manual-desenho/procedimentos", "Procedimentos de Desenho"],
  ["/manual-desenho/templates", "Templates e Materiais"],
  ["/busca", "Buscar"],
] as const;

test.describe("visitante, sem login", () => {
  for (const [endereco, titulo] of PAGINAS_CONSULTA) {
    test(`abre ${endereco}`, async ({ page }) => {
      await page.goto(endereco);

      await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();
      await expect(page.getByText("Não foi possível carregar esta página")).toHaveCount(0);
    });
  }

  test("busca sem acento e avisa quando não encontra nada", async ({ page }) => {
    await page.goto("/manual-campo");
    const busca = page.getByLabel("Buscar código ou elemento");

    await busca.fill("onibus");
    await expect(page.getByText("1 resultado", { exact: true })).toBeVisible();
    await expect(page.getByRole("list", { name: "Resultados" })).toContainText(MARCADOR_BANCO_TESTES.nome);

    await busca.fill("xyz");
    await expect(page.getByText("Nenhum resultado para “xyz”.")).toBeVisible();
  });

  test("mostra o aviso de lista vazia quando o assunto não tem cadastro", async ({ page }) => {
    await page.goto("/manual-desenho/procedimentos");

    await expect(page.getByText("Nenhum procedimento de desenho cadastrado ainda.")).toBeVisible();
  });

  test("os endereços antigos do Civil 3D e do ClickUp levam para as páginas novas dos softwares", async ({ page }) => {
    await page.goto("/manual-desenho");
    await expect(page).toHaveURL(/\/softwares\/civil-3d$/);

    await page.goto("/manual-desenho/clickup");
    await expect(page).toHaveURL(/\/softwares\/clickup$/);
  });

  test("software que não está cadastrado mostra a página não encontrada", async ({ page }) => {
    await page.goto("/softwares/nao-existe");

    await expect(page.getByRole("heading", { level: 1, name: "Página não encontrada" })).toBeVisible();
  });

  test("o link enviado pelo WhatsApp mostra o título da página, a imagem e pede para não aparecer no Google", async ({ request }) => {
    const resposta = await request.get("/manual-campo", { headers: { "user-agent": "WhatsApp/2.23.20.0 A" } });
    const cabecalho = (await resposta.text()).split("</head>")[0];

    expect(cabecalho).toContain('<meta property="og:title" content="Códigos e Elementos — SPT"/>');
    expect(cabecalho).toMatch(/<meta property="og:image" content="https:\/\/sistemapadronizacaotopografico\.vercel\.app\/opengraph-image\.png/);
    expect(cabecalho).toContain('<meta name="robots" content="noindex, nofollow"/>');
    expect((await request.get("/opengraph-image.png")).ok()).toBe(true);
  });

  test("o link de um item abre direto nele, e a prévia do WhatsApp mostra o nome dele", async ({ page, request }) => {
    const endereco = `/manual-campo?item=${MARCADOR_BANCO_TESTES.slug}`;
    const resposta = await request.get(endereco, { headers: { "user-agent": "WhatsApp/2.23.20.0 A" } });
    expect((await resposta.text()).split("</head>")[0]).toContain(
      `<meta property="og:title" content="${MARCADOR_BANCO_TESTES.nome} — SPT"/>`,
    );

    await page.goto(endereco);
    await expect(page.getByRole("button", { name: new RegExp(MARCADOR_BANCO_TESTES.nome) })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(page.getByRole("article").getByText(MARCADOR_BANCO_TESTES.descricao)).toBeVisible();
  });

  test("a lupa do topo abre a busca geral, o resultado abre o item, e o Voltar traz a busca de volta", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("banner").getByRole("link", { name: "Buscar" }).click();
    await expect(page).toHaveURL(/\/busca$/);

    const campo = page.getByRole("searchbox", { name: "Buscar em todo o SPT" });
    await expect(campo).toBeFocused();
    await campo.fill("onibus");
    await expect(page).toHaveURL(/\/busca\?termo=onibus$/);

    await page
      .getByRole("list", { name: "Códigos e Elementos" })
      .getByRole("link", { name: new RegExp(MARCADOR_BANCO_TESTES.nome) })
      .click();
    await expect(page).toHaveURL(new RegExp(`/manual-campo\\?item=${MARCADOR_BANCO_TESTES.slug}$`));
    await expect(page.getByRole("article").getByText(MARCADOR_BANCO_TESTES.descricao)).toBeVisible();

    await page.goBack();
    await expect(campo).toHaveValue("onibus");
    await expect(page.getByRole("list", { name: "Códigos e Elementos" })).toContainText(MARCADOR_BANCO_TESTES.nome);
  });

  test("o painel pede login", async ({ page }) => {
    await page.goto("/admin/templates/registrar");

    await expect(page).toHaveURL(/\/entrar/);
  });
});
