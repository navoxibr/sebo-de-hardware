import { expect, test } from "@playwright/test";
import { MODELO_COM_DADOS, MODELO_SEM_ANUNCIOS } from "./ajudantes";

test.describe("página do modelo", () => {
  test("mostra ficha, faixas por condição, histórico de seis meses e anúncios de demonstração", async ({ page }) => {
    await page.goto(MODELO_COM_DADOS);

    await expect(page.getByRole("heading", { level: 1, name: "GeForce RTX 3060 12GB" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Ficha técnica" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Preço de referência" })).toBeVisible();
    await expect(page.getByText("Dados e anúncios de demonstração.", { exact: false })).toBeVisible();
    await expect(page.getByText("Amostras insuficientes", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Histórico de seis meses" })).toBeVisible();
    await expect(page.getByRole("table").nth(1).getByText("dez/2026")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Anúncios ativos" })).toBeVisible();
    await expect(page.locator('section[aria-labelledby="ofertas-modelo"] li')).toHaveCount(4);
  });

  test("filtra anúncios por condição e ordena pelo preço no Pix", async ({ page }) => {
    await page.goto(MODELO_COM_DADOS);

    await page.getByRole("combobox", { name: "Condição" }).click();
    await page.getByRole("option", { name: "Bom", exact: true }).click();
    await expect(page.locator('section[aria-labelledby="ofertas-modelo"] li')).toHaveCount(1);
    await expect(page.locator('section[aria-labelledby="ofertas-modelo"] li').first()).toContainText("R$ 1.390");

    await page.getByRole("combobox", { name: "Condição" }).click();
    await page.getByRole("option", { name: "Todas as condições" }).click();
    await page.getByRole("combobox", { name: "Ordenar por" }).click();
    await page.getByRole("option", { name: "Maior preço" }).click();
    await expect(page.locator('section[aria-labelledby="ofertas-modelo"] li').first()).toContainText("R$ 1.670");
  });

  test("tooltip do gráfico funciona pelo teclado e cada anúncio abre sua unidade", async ({ page }) => {
    await page.goto(MODELO_COM_DADOS);

    const ponto = page.getByRole("button", { name: /jul\/2026: preço médio no Pix/i });
    await ponto.focus();
    await expect(page.getByRole("tooltip")).toContainText("R$ 1.512");

    await page.getByRole("link", { name: "Ver anúncio" }).first().click();
    await expect(page).toHaveURL(/\/p\/nvidia-geforce-rtx-3060-12gb-0007\?oferta=/);
    await expect(page.getByRole("heading", { level: 1, name: "GeForce RTX 3060 12GB" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver todas as ofertas deste modelo" })).toHaveAttribute("href", MODELO_COM_DADOS);
  });

  test("modelo sem ofertas mostra estado vazio e modelo inexistente mostra a página de erro", async ({ page }) => {
    await page.goto(MODELO_SEM_ANUNCIOS);
    await expect(page.getByText("Nenhuma peça deste modelo está anunciada agora.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Histórico de preço" })).toBeVisible();

    await page.goto("/modelo/modelo-que-nao-existe");
    await expect(page.getByRole("heading", { level: 1, name: "Página não encontrada." })).toBeVisible();
  });
});
