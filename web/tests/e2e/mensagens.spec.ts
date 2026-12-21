import { expect, test, type Page } from "@playwright/test";
import { simularViaCep } from "./ajudantes";

function emailDaExecucao() {
  const titulo = test.info().title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `mensagens-${titulo}@exemplo.com`;
}

async function entrar(page: Page) {
  const email = emailDaExecucao();
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page).toHaveURL(/\/conta\/pedidos$/);
  await page.goto("/conta/mensagens");
  await expect(page.getByRole("heading", { name: "Mensagens" })).toBeVisible();
}

async function selecionarConversa(page: Page, nome: string, detalhe?: string) {
  const item = page.getByRole("button", { name: new RegExp(nome) });
  await (detalhe ? item.filter({ hasText: detalhe }) : item).click();
}

async function preencherProposta(page: Page, valor: string) {
  await page.getByLabel("Valor da proposta").fill(valor);
  await page.getByRole("button", { name: "Enviar proposta" }).click();
}

test.beforeEach(async ({ page }) => {
  await simularViaCep(page);
});

test("fixa o anúncio, renderiza texto como texto e bloqueia contato sem ecoar o conteúdo", async ({ page }) => {
  await entrar(page);
  await expect(page.getByText("Anúncio fixado")).toBeVisible();
  await expect(page.getByRole("heading", { name: /NVIDIA GeForce RTX 3060/i })).toBeVisible();

  const textoInofensivo = "<script>window.__seboXss = true</script>";
  const envioTexto = page.waitForResponse((item) => item.url().includes("/api/conta/mensagens/demo-comprador/mensagens") && item.request().method() === "POST");
  await page.getByLabel("Mensagem", { exact: true }).fill(textoInofensivo);
  await page.getByRole("button", { name: "Enviar" }).click();
  expect((await envioTexto).ok()).toBe(true);
  await expect(page.getByRole("log").getByText(textoInofensivo, { exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as Window & { __seboXss?: boolean }).__seboXss)).toBeUndefined();

  const contato = "meu email pessoa.teste@example.com";
  const resposta = page.waitForResponse((item) => item.url().includes("/api/conta/mensagens/demo-comprador/mensagens") && item.request().method() === "POST");
  await page.getByLabel("Mensagem", { exact: true }).fill(contato);
  await page.getByRole("button", { name: "Enviar" }).click();
  const retorno = await resposta;
  const corpo = await retorno.json();
  expect(corpo.estado).toBe("bloqueada");
  expect(JSON.stringify(corpo)).not.toContain(contato);
  await expect(page.getByRole("alert").getByText(/Por segurança/)).toBeVisible();
  await expect(page.getByRole("log").getByText(contato, { exact: true })).toHaveCount(0);
});

test("não cobre o compositor de mensagem com a busca flutuante no mobile", async ({ page }) => {
  await entrar(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.getByLabel("Mensagem", { exact: true })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Atalho de busca" })).toHaveCount(0);
});

test("recusa uma proposta abaixo do piso com resposta neutra e sem expor o piso", async ({ page }) => {
  await entrar(page);
  await selecionarConversa(page, "Nanda Garimpa", "Sim. O anúncio informa a condição");
  await page.getByRole("button", { name: "Fazer proposta" }).click();
  const resposta = page.waitForResponse((item) => item.url().includes("/api/conta/mensagens/demo-comprador/propostas") && item.request().method() === "POST");
  await preencherProposta(page, "5.00");
  const retorno = await resposta;
  const corpo = await retorno.json();
  expect(corpo.estado).toBe("abaixo-do-limite");
  expect(corpo).not.toHaveProperty("piso");
  expect(corpo).not.toHaveProperty("limitePrivadoCentavos");
  expect(JSON.stringify(corpo)).not.toMatch(/125000|1250/);
  expect(corpo.mensagem.toLowerCase()).not.toMatch(/piso|limite/);
  await expect(page.getByRole("alert").getByText(/Não foi possível enviar esse valor/)).toBeVisible();
  await expect(page.getByText(/R\$\s*1[.]250/)).toHaveCount(0);
});

test("vendedor recusa uma proposta ativa", async ({ page }) => {
  await entrar(page);
  await selecionarConversa(page, "Retro Hardware");
  await page.getByRole("button", { name: "Recusar" }).click();
  await expect(page.getByRole("article", { name: "Proposta recusada" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Recusar" })).toHaveCount(0);
});

test("vendedor envia contraproposta e incrementa a rodada", async ({ page }) => {
  await entrar(page);
  await selecionarConversa(page, "Lucas PC");
  await expect(page.getByText("Rodada 1 de 3")).toBeVisible();
  await page.getByRole("button", { name: "Contrapropor" }).click();
  await preencherProposta(page, "1500.00");
  await expect(page.getByText("Rodada 2 de 3")).toBeVisible();
  await expect(page.getByRole("article", { name: "Contraproposta" })).toBeVisible();
});

test("encerra contrapropostas ao atingir a terceira rodada", async ({ page }) => {
  await entrar(page);
  await selecionarConversa(page, "PC do Vale");
  await expect(page.getByText("Rodada 2 de 3")).toBeVisible();
  await page.getByRole("button", { name: "Contrapropor" }).click();
  await preencherProposta(page, "1600.00");
  await expect(page.getByText("Rodada 3 de 3")).toBeVisible();
  await expect(page.getByText(/Limite de rodadas atingido/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Contrapropor" })).toHaveCount(0);
});

test("comprador aceita a contraproposta e consegue comprar pelo valor acordado", async ({ page }) => {
  await entrar(page);
  await selecionarConversa(page, "Nanda Garimpa", "Fiz uma contraproposta no anúncio");
  await page.getByRole("button", { name: "Aceitar" }).click();
  await expect(page.getByRole("article", { name: "Proposta aceita" })).toBeVisible();
  await page.getByRole("link", { name: /Comprar por/ }).click();
  await expect(page).toHaveURL(/\/checkout\/proposta\/proposta-demo-responder$/);
  await expect(page.getByText("Valor combinado")).toBeVisible();
  await expect(page.getByRole("button", { name: /Confirmar compra por/ })).toBeVisible();
  await expect(page.getByText(/Reserva válida por/)).toBeVisible();
  await page.getByRole("button", { name: /Confirmar compra por/ }).click();
  await expect(page.getByText("Compra de demonstração registrada")).toBeVisible();
  await expect(page.getByText(/Nenhum pagamento foi processado/)).toBeVisible();
});

test("proposta vencida não oferece aceite nem compra", async ({ page }) => {
  await entrar(page);
  await selecionarConversa(page, "PC do Lucas");
  await expect(page.getByRole("article", { name: "Proposta vencida" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Aceitar" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Comprar por/ })).toHaveCount(0);
});

test("reserva aceita pelo vendedor expõe checkout ao comprador dentro de duas horas", async ({ page }) => {
  await entrar(page);
  await selecionarConversa(page, "Nanda Garimpa", "Aceitei a condição");
  await expect(page.getByRole("article", { name: "Proposta aceita" })).toBeVisible();
  await expect(page.getByText(/Reserva/).first()).toBeVisible();
  await page.getByRole("link", { name: /Comprar por/ }).click();
  await expect(page).toHaveURL(/\/checkout\/proposta\/proposta-demo-reserva$/);
  await expect(page.getByRole("heading", { name: "Finalizar compra" })).toBeVisible();
});

test("falha temporária permite retry com a mesma mensagem", async ({ page }) => {
  await entrar(page);
  let tentativas = 0;
  await page.route("**/api/conta/mensagens/demo-comprador/mensagens", async (route) => {
    tentativas += 1;
    if (tentativas === 1) await route.abort("failed");
    else await route.continue();
  });
  const mensagem = "Ainda tem a caixa original?";
  await page.getByLabel("Mensagem", { exact: true }).fill(mensagem);
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByRole("button", { name: "Tentar novamente" })).toBeVisible();
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByRole("log").getByText(mensagem, { exact: true })).toHaveCount(1);
  expect(tentativas).toBe(2);
});

test("busca conversas por participante e anúncio", async ({ page }) => {
  await entrar(page);
  await page.getByRole("searchbox", { name: "Buscar conversas" }).fill("Retro Hardware");
  await expect(page.getByRole("button", { name: /Retro Hardware/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Lucas PC/ })).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Buscar conversas" }).fill("Samsung 980");
  await expect(page.getByRole("button", { name: /Lucas PC/ })).toBeVisible();
});
