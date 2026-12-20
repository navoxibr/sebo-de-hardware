import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { randomInt, randomUUID } from "node:crypto";

function cpfDeExecucao() {
  let base: string;
  do {
    base = String(randomInt(100_000_000, 1_000_000_000));
  } while ([...base].every((digito) => digito === base[0]));
  const digito = (valor: string, tamanho: number) => {
    const soma = [...valor.slice(0, tamanho)].reduce((total, numero, indice) => total + Number(numero) * (tamanho + 1 - indice), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? "0" : String(resto);
  };
  const primeiro = digito(base, 9);
  return `${base}${primeiro}${digito(`${base}${primeiro}`, 10)}`;
}

async function entrarVendedor(page: Page) {
  const email = `area-vendedor-${randomUUID()}@exemplo.com`;
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page).toHaveURL(/\/conta\/pedidos$/);
  await page.goto("/conta/dados");
  await page.getByLabel("CPF").fill(cpfDeExecucao());
  await page.getByRole("button", { name: "Quero vender" }).click();
  await expect(page).toHaveURL(/\/conta\/verificacao$/);
}

async function abrirAcoes(page: Page, modelo: string) {
  await page.getByRole("button", { name: `Ações do anúncio ${modelo}` }).first().click();
}

test("menu de anúncios filtra, bloqueia edição de vendido e explica reservado", async ({ page }) => {
  await entrarVendedor(page);
  await page.goto("/conta/anuncios");
  await expect(page.getByRole("note").filter({ hasText: "modo de demonstração" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Comprar" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Vender" })).toBeVisible();
  await expect(page.getByText("Este anúncio está reservado.")).toBeVisible();
  await expect(page.getByText("Este anúncio já foi vendido e não pode ser editado.")).toBeVisible();
  const axeInicial = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(axeInicial.violations.map((violacao) => violacao.id)).toEqual([]);
  await abrirAcoes(page, "AMD Ryzen 5 5600");
  await expect(page.getByRole("menuitem", { name: "Edição indisponível" })).toBeDisabled();
  const axeMenu = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(axeMenu.violations.map((violacao) => ({ id: violacao.id, ajuda: violacao.help, alvos: violacao.nodes.map((no) => no.target) }))).toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: /Encerrados/ }).click();
  await expect(page.getByText("AMD Ryzen 5 5600")).toBeVisible();
  await expect(page.getByText("GeForce RTX 3060 12GB")).toHaveCount(0);
});

test("pausar pode ser desfeito e retomar aparece como ação do anúncio", async ({ page }) => {
  await entrarVendedor(page);
  await page.goto("/conta/anuncios");
  await abrirAcoes(page, "GeForce RTX 3060 12GB");
  await page.getByRole("menuitem", { name: "Pausar anúncio" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Anúncio pausado" })).toBeVisible();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Anúncio retomado" })).toBeVisible();
  await abrirAcoes(page, "GeForce RTX 3060 12GB");
  await expect(page.getByRole("menuitem", { name: "Pausar anúncio" })).toBeVisible();
});

test("encerrar exige confirmação e atualiza o estado retornado pela rota", async ({ page }) => {
  await entrarVendedor(page);
  await page.goto("/conta/anuncios");
  await abrirAcoes(page, "Radeon RX 6600 8GB");
  await page.getByRole("menuitem", { name: "Encerrar anúncio" }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Encerrar anúncio?" })).toBeVisible();
  const axeConfirmacao = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(axeConfirmacao.violations.map((violacao) => violacao.id)).toEqual([]);
  await page.getByRole("dialog").getByRole("button", { name: "Encerrar anúncio" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Anúncio encerrado" })).toBeVisible();
  await page.getByRole("tab", { name: /Encerrados/ }).click();
  await expect(page.getByText("Radeon RX 6600 8GB")).toBeVisible();
});

test("edição reaproveita o wizard e persiste o rascunho pela API da conta", async ({ page }) => {
  await entrarVendedor(page);
  await page.goto("/conta/anuncios/demo-anuncio-publicado?etapa=6");
  await expect(page.getByRole("heading", { name: "Editar anúncio" })).toBeVisible();
  const preco = page.getByLabel("Preço que você pede");
  await expect(preco).toHaveValue("145000");
  await preco.fill("146500");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Alterações salvas" })).toBeVisible();
  const rascunho = await page.evaluate(async () => fetch("/api/conta/anuncios/demo-anuncio-publicado", { cache: "no-store" }).then((resposta) => resposta.json()).then((resposta: { rascunho: { preco?: number } }) => resposta.rascunho));
  expect(rascunho.preco).toBe(146500);
  await expect(page.getByRole("button", { name: "Publicar anúncio" })).toHaveCount(0);
});

test("carteira pagina o extrato e indica o repasse retido pela disputa sem overflow móvel", async ({ page }) => {
  await entrarVendedor(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/conta/carteira");
  await expect(page.getByRole("heading", { name: "Carteira" })).toBeVisible();
  await expect(page.getByRole("note").filter({ hasText: "Valores de demonstração" })).toBeVisible();
  await expect(page.getByText("Repasse bloqueado durante a disputa")).toBeVisible();
  const extratoMovel = page.getByRole("list", { name: "Movimentações da carteira" });
  await expect(extratoMovel.getByText("Venda #4098 · Radeon RX 6600")).toBeVisible();
  await page.getByRole("button", { name: "Próxima" }).click();
  await expect(extratoMovel.getByText("Venda #4099 · Teclado mecânico")).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto("/conta/carteira");
  await expect(page.getByRole("heading", { name: "Extrato" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(768);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.getByRole("table")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
});

test("modo HTTP mostra a pendência do Back em vez de valores simulados", async ({ page }) => {
  await entrarVendedor(page);
  await page.route("**/api/conta/carteira?page=1", async (route) => route.fulfill({ status: 503, json: { erro: "A carteira aguarda o contrato de saldos e extrato do Back #46.", codigo: "contrato-carteira-pendente" } }));
  await page.goto("/conta/carteira");
  await expect(page.getByRole("alert").filter({ hasText: "Back #46" })).toBeVisible();
  await expect(page.getByText("Valores de demonstração")).toHaveCount(0);
});
