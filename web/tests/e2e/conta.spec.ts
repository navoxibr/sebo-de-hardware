import { expect, test } from "@playwright/test";
import { PECA_DISPONIVEL, preencherEntrega, simularViaCep, visivel } from "./ajudantes";

async function entrar(page: import("@playwright/test").Page) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill("Ana@Exemplo.com");
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.keyboard.type("123456");
  await expect(page).toHaveURL(/\/conta\/pedidos$/);
}

test.beforeEach(async ({ page }) => {
  await simularViaCep(page);
});

test("conta exige login e leva de volta depois de entrar", async ({ page }) => {
  await page.goto("/conta/salvos");
  await expect(page.getByRole("heading", { name: "Entre para ver sua conta." })).toBeVisible();
  await page.getByRole("link", { name: "Entrar" }).last().click();
  await expect(page).toHaveURL(/volta=%2Fconta%2Fsalvos/);
  await page.getByLabel("E-mail").fill("ana@exemplo.com");
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.keyboard.type("123456");
  await expect(page).toHaveURL(/\/conta\/salvos$/);
});

test("login valida e-mail e código", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill("errado");
  await page.getByRole("button", { name: "Enviar código" }).click();
  await expect(page.getByText(/e-mail válido/)).toBeVisible();
  await page.getByLabel("E-mail").fill("ana@exemplo.com");
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.keyboard.type("111111");
  await expect(page.getByText(/Código incorreto/)).toBeVisible();
});

test("destino de login externo é ignorado", async ({ page }) => {
  await page.goto("/entrar?volta=//malicioso.com");
  await page.getByLabel("E-mail").fill("ana@exemplo.com");
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.keyboard.type("123456");
  await expect(page).toHaveURL(/\/conta\/pedidos$/);
});

test("pedido aparece na conta com o detalhe", async ({ page }) => {
  await entrar(page);
  await page.goto(PECA_DISPONIVEL);
  await page.getByRole("button", { name: "Comprar agora" }).click();
  await preencherEntrega(page);
  await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
  await expect(page).toHaveURL(/obrigado$/);
  await page.goto("/conta/pedidos");
  await visivel(page, "main a[href*='/conta/pedidos/']").first().click();
  await expect(visivel(page, "span").filter({ hasText: "Aguardando pagamento" }).first()).toBeVisible();
  await expect(visivel(page, "a").filter({ hasText: "Samsung 980 500GB" })).toBeVisible();
});

test("salvos e endereços", async ({ page }) => {
  await entrar(page);
  await page.goto(PECA_DISPONIVEL);
  await page.getByRole("button", { name: /^Salvar/ }).click();
  await page.goto("/conta/salvos");
  await expect(visivel(page, "article")).toHaveCount(1);
  await page.getByRole("button", { name: /Tirar/ }).click();
  await expect(page.getByRole("heading", { name: "Nenhuma peça salva." })).toBeVisible();

  await page.goto("/conta/enderecos");
  await page.getByRole("button", { name: "Novo endereço" }).click();
  await page.getByRole("button", { name: "Salvar endereço" }).click();
  await expect(page.getByRole("dialog").locator("[data-slot=field-error]").first()).toBeVisible();
  await page.getByLabel("Nome do endereço").fill("Casa");
  await page.getByLabel("CEP").fill("01310100");
  await expect(page.getByLabel("Endereço", { exact: true })).toHaveValue("Avenida Paulista");
  await page.getByLabel("Número").fill("10");
  await page.getByRole("button", { name: "Salvar endereço" }).click();
  await expect(visivel(page, "main li").filter({ hasText: "Casa" })).toHaveCount(1);
});

test("privacidade baixa os dados e exclui a conta", async ({ page }) => {
  await entrar(page);
  await page.goto("/conta/privacidade");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Baixar arquivo" }).click()]);
  expect(download.suggestedFilename()).toBe("meus-dados-sebo-de-hardware.json");
  await page.getByRole("button", { name: "Excluir conta" }).click();
  await page.getByRole("button", { name: "Sim, excluir tudo" }).click();
  await expect(page).toHaveURL("/");
  const estado = await page.evaluate(() => JSON.parse(localStorage.getItem("sh-loja") ?? "{}").state);
  expect(estado.usuario).toBeNull();
  expect(estado.pedidos).toEqual([]);
});
