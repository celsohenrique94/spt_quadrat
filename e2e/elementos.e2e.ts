import { expect, test } from "@playwright/test";
import { registrarOpcao, salvarEConferir } from "./auxiliares";
import { ARQUIVO_LOGIN_ADMIN } from "./dadosIniciais";

test.use({ storageState: ARQUIVO_LOGIN_ADMIN });

const ID_VIDEO = "aqz-KE-bpKQ";

test("elemento com foto e vídeo: a consulta mostra a miniatura, que amplia na mesma tela, e a capa do vídeo", async ({ page }) => {
  await registrarOpcao(page, "tipos-elemento", "Linha");
  await registrarOpcao(page, "categorias-elemento", "Drenagem");

  await page.goto("/admin/elementos/registrar");
  await page.locator("#elemento-codigo").fill("mf");
  await page.locator("#elemento-nome").fill("Meio-fio");
  await page.locator("#elemento-tipo").selectOption({ label: "Linha" });
  await page.locator("#elemento-categoria").selectOption({ label: "Drenagem" });
  await page.locator("#elemento-descricao").fill("Levantar a face superior do meio-fio.");
  // O link é colado: o envio ao Cloudinary não é testado aqui, para não gastar créditos.
  await page.locator("#elemento-link-foto").fill("https://res.cloudinary.com/demo/image/upload/sample.jpg");
  await page.locator("#elemento-link-video").fill(`https://youtu.be/${ID_VIDEO}`);
  await salvarEConferir(page, "Registro concluído.");

  await page.goto("/manual-campo");
  await page.getByLabel("Buscar código ou elemento").fill("meio-fio");
  await page.getByRole("list", { name: "Resultados" }).getByRole("button", { name: /Meio-Fio/ }).click();

  const detalhe = page.locator("article");
  await expect(detalhe.getByRole("heading", { name: "Meio-Fio" })).toBeVisible();
  await expect(detalhe.getByText("MF", { exact: true }).first()).toBeVisible();
  await expect(detalhe.getByRole("img", { name: "Foto de referência" })).toHaveAttribute("src", /f_auto,q_auto/);

  const botaoAmpliar = detalhe.getByRole("button", { name: "Ampliar: Foto de referência" });
  const fotoAmpliada = page.getByRole("dialog", { name: "Foto de referência" });
  await botaoAmpliar.click();
  await expect(fotoAmpliada.getByRole("img")).toBeVisible();
  await fotoAmpliada.getByRole("button", { name: "Fechar imagem" }).click();
  await expect(fotoAmpliada).toBeHidden();

  await botaoAmpliar.click();
  await expect(fotoAmpliada).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(fotoAmpliada).toBeHidden();

  await botaoAmpliar.click();
  await expect(fotoAmpliada).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(fotoAmpliada).toBeHidden();

  const capaDoVideo = detalhe.getByRole("button", { name: "Assistir: Vídeo explicativo" });
  await expect(capaDoVideo.locator("img")).toHaveAttribute("src", new RegExp(`i\\.ytimg\\.com/vi/${ID_VIDEO}/`));
  // O player (sem cookies) só é carregado depois do toque.
  await expect(detalhe.locator("iframe")).toHaveCount(0);
  await capaDoVideo.click();
  await expect(detalhe.locator("iframe")).toHaveAttribute("src", new RegExp(`youtube-nocookie\\.com/embed/${ID_VIDEO}`));

  // No celular, o Voltar com a foto ampliada retorna à lista, que continua respondendo ao toque.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/manual-campo");
  const itemNaLista = page.getByRole("list", { name: "Resultados" }).getByRole("button", { name: /Meio-Fio/ });
  await itemNaLista.click();
  await botaoAmpliar.click();
  await expect(fotoAmpliada).toBeVisible();
  await page.goBack();
  await expect(fotoAmpliada).toBeHidden();
  await itemNaLista.click();
  await expect(detalhe.getByRole("heading", { name: "Meio-Fio" })).toBeVisible();
  await expect(fotoAmpliada).toBeHidden();
});
