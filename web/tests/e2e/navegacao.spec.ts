import { expect, test } from "@playwright/test";
import { MODELO_COM_DADOS, visivel } from "./ajudantes";

test("home mostra o hero, as seções e o link para pular o menu", async ({ page }) => {
  await page.goto("/");
  await expect(visivel(page, "h1")).toHaveText("Peças de PC usadas com testes informados pelo vendedor.");
  for (const titulo of ["Categorias", "Chegou essa semana", "Melhores ofertas", "Como ler os testes das peças", "Quanto você quer gastar?"]) {
    await expect(page.getByRole("heading", { name: titulo })).toBeVisible();
  }
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Pular para o conteúdo" })).toBeFocused();
});

test("mega-menu abre com clique e fecha com Esc", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Categorias" }).first().click();
  await expect(page.getByRole("link", { name: "Placas de vídeo" }).last()).toBeVisible();
  await expect(page.getByText("Mais procurados")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Mais procurados")).toBeHidden();
});

test("chip de categoria leva à listagem", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Categorias" }).getByRole("link", { name: "Memórias RAM" }).click();
  await expect(page).toHaveURL(/\/c\/memorias$/);
  await expect(visivel(page, "h1")).toHaveText("Memórias RAM");
});

test("header compacta ao rolar", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(async () => {
    await page.mouse.wheel(0, 800);
    await expect(page.locator("header[data-compacto]")).toBeVisible({ timeout: 1000 });
  }).toPass();
});

test("página inexistente mostra o 404 da marca", async ({ page }) => {
  await page.goto("/nao-existe");
  await expect(visivel(page, "h1")).toHaveText("Página não encontrada.");
});

test("páginas de confiança abrem com o título certo", async ({ page }) => {
  const rotas: [string, RegExp][] = [
    ["/como-testamos", /Testes informados pelo vendedor/],
    ["/compra-protegida", /Compra protegida/],
    ["/ajuda", /Perguntas frequentes/],
    ["/sobre", /Sobre o Sebo de Hardware/],
    ["/ofertas", /Ofertas/],
    ["/categorias", /Categorias/],
  ];
  for (const [rota, titulo] of rotas) {
    const r = await page.goto(rota);
    expect(r?.status(), rota).toBe(200);
    await expect(visivel(page, "h1").first(), rota).toHaveText(titulo);
  }
});

test("rota antiga redireciona permanentemente para a compra protegida", async ({ request }) => {
  const resposta = await request.get("/garantia", { maxRedirects: 0 });
  expect(resposta.status()).toBe(308);
  expect(resposta.headers().location).toBe("/compra-protegida");
});

test("produto mostra parcelamento de acordo com as regras do mock", async ({ page }) => {
  await page.goto("/p/samsung-980-500gb-0062");
  await expect(page.getByText(/12× de .*sem juros/).first()).toBeVisible();
  await expect(page.getByText(/Compra protegida: conteste em até 7 dias/)).toBeVisible();
});

test("FAQ abre uma resposta", async ({ page }) => {
  await page.goto("/ajuda");
  await page.getByRole("button", { name: /O que significa peça única/ }).click();
  await expect(page.getByText(/Cada item é uma unidade só/)).toBeVisible();
});

test("sem rolagem horizontal no mobile", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  for (const rota of ["/", "/c/memorias", "/busca?q=rtx", "/p/samsung-980-500gb-0062", MODELO_COM_DADOS, "/carrinho", "/checkout", "/entrar", "/ajuda"]) {
    await page.goto(rota);
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw, `${rota} estoura a largura`).toBe(cw);
  }
  await ctx.close();
});
