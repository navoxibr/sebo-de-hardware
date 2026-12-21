import { expect, test } from "@playwright/test";
import { visivel } from "./ajudantes";

const contagem = (page: import("@playwright/test").Page) => visivel(page, "[role=status]").first();

test("categoria lista as peças e filtra por condição pela URL (filtros laterais)", async ({ page }) => {
  await page.goto("/c/placas-de-video");
  await expect(contagem(page)).toHaveText("16 peças");
  const lateral = page.getByRole("complementary", { name: "Filtros" });
  await lateral.getByText("Muito bom").click();
  await expect(page).toHaveURL(/condicao=muito-bom/);
  await expect(contagem(page)).not.toHaveText("16 peças");
  await lateral.getByRole("button", { name: /Limpar/ }).click();
  await expect(page).not.toHaveURL(/condicao/);
  await expect(contagem(page)).toHaveText("16 peças");
});

test("filtra por especificação na lateral e ordena", async ({ page }) => {
  await page.goto("/c/placas-de-video");
  await page.getByRole("complementary", { name: "Filtros" }).getByText(/^8GB$/).click();
  await expect(page).toHaveURL(/spec_Mem/);
  await page.locator("select").selectOption("menor-preco");
  await expect(page).toHaveURL(/ordenar=menor-preco/);
});

test("no mobile os filtros ficam na gaveta e nos chips", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("/c/placas-de-video");
  await page.getByRole("button", { name: /Todos os filtros/ }).click();
  await page.getByRole("dialog").getByText(/^8GB$/).click();
  await expect(page).toHaveURL(/spec_Mem/);
  await ctx.close();
});

test("home oferece busca de GPU e atalhos só para modelos disponíveis", async ({ page }) => {
  await page.goto("/");
  const diferenciais = page.getByRole("region", { name: "Compre usado com mais informação" });
  await expect(diferenciais.getByText("Dinheiro em custódia")).toBeVisible();
  await expect(diferenciais.getByText(/No mock/)).toBeVisible();
  await expect(diferenciais.getByText("Venda entre pessoas")).toBeVisible();
  await expect(diferenciais.getByText("Disputa protegida")).toBeVisible();
  const atalhos = page.getByRole("navigation", { name: "Modelos de placas de vídeo disponíveis" });
  await expect(atalhos.getByRole("link").first()).toBeVisible();
  await atalhos.getByRole("link", { name: "GeForce RTX 3060 12GB", exact: true }).click();
  await expect(page).toHaveURL(/spec_Modelo=GeForce\+RTX\+3060\+12GB/);
  await expect(visivel(page, "h1")).toHaveText("Placas de vídeo");

  await page.goto("/");
  const busca = page.getByRole("combobox", { name: "Buscar modelo de placa de vídeo" });
  await busca.fill("rtx 4060");
  await expect(page.getByRole("option").first()).toContainText("RTX 4060");
});

test("facetas de GPU usam modelo, série e capacidade, aceitando URL antiga de memória", async ({ page }) => {
  await page.goto("/c/placas-de-video?spec_S%C3%A9rie=RTX%2040");
  await expect(contagem(page)).toHaveText("1 peça");
  await expect(visivel(page, "article").first()).toContainText("RTX 4060");

  await page.goto("/c/placas-de-video?spec_Mem%C3%B3ria=12GB%20GDDR6");
  await expect(contagem(page)).toHaveText("2 peças");
  await expect(visivel(page, "article").first()).toContainText("12GB");
});

test("cada filtro de GPU cria histórico de navegação", async ({ page }) => {
  await page.goto("/c/placas-de-video");
  const filtros = page.getByRole("complementary", { name: "Filtros" });
  await filtros.getByText(/^RTX 40$/).click();
  await expect(page).toHaveURL(/spec_S%C3%A9rie=RTX\+40/);
  await page.goBack();
  await expect(page).toHaveURL("/c/placas-de-video");
});

test("filtros vêm da URL e valores inválidos são ignorados", async ({ page }) => {
  await page.goto("/busca?condicao=xx&ate=abc&mostrar=-5");
  await expect(contagem(page)).toHaveText("128 peças");
  await page.goto("/busca?condicao=muito-bom&marca=Kingston");
  await expect(contagem(page)).not.toHaveText("128 peças");
});

test("busca por termo, vazio e carregar mais", async ({ page }) => {
  await page.goto("/busca?q=rtx+3060");
  await expect(visivel(page, "h1")).toHaveText("Resultados para “rtx 3060”");
  await expect(contagem(page)).toHaveText("2 peças");

  await page.goto("/busca?q=zzzz");
  await expect(page.getByRole("heading", { name: "Nenhuma peça por aqui." })).toBeVisible();

  await page.goto("/busca");
  await page.getByRole("link", { name: /Carregar mais/ }).click();
  await expect(page).toHaveURL(/mostrar=48/);
  await expect(visivel(page, "article")).toHaveCount(48);
});

test("busca do cabeçalho sugere, busca com Enter e lembra o histórico", async ({ page }) => {
  await page.goto("/");
  const campo = page.getByRole("combobox", { name: "Buscar peças" });
  await campo.fill("ryzen");
  await expect(page.getByRole("option").first()).toContainText("Ryzen");
  await campo.fill("ssd nvme");
  await campo.press("Enter");
  await expect(page).toHaveURL(/busca\?q=ssd%20nvme/);
  await page.goto("/");
  await campo.click();
  await expect(page.getByRole("option", { name: "ssd nvme" })).toBeVisible();
});
