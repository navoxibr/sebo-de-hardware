import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

const idExecucao = randomUUID().slice(0, 8);

function emailDaExecucao() {
  const titulo = test.info().title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `vendas-${titulo}-${idExecucao}@exemplo.com`;
}

function cpfDaExecucao(): string {
  const titulo = `${test.info().title}:${test.info().parallelIndex}:${idExecucao}`;
  const hash = [...titulo].reduce((valor, caractere) => (valor * 31 + caractere.charCodeAt(0)) % 899_999_999, 17);
  const base = String(100_000_000 + hash);
  const digito = (valor: string, tamanho: number) => {
    const soma = [...valor.slice(0, tamanho)].reduce((total, numero, indice) => total + Number(numero) * (tamanho + 1 - indice), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? "0" : String(resto);
  };
  const primeiro = digito(base, 9);
  const segundo = digito(`${base}${primeiro}`, 10);
  return `${base}${primeiro}${segundo}`;
}

async function entrar(page: Page, vendedor = false) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(emailDaExecucao());
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page).toHaveURL(/\/conta\/pedidos$/);
  if (vendedor) {
    await page.goto("/conta/dados");
    await page.getByLabel("CPF").fill(cpfDaExecucao());
    await page.getByRole("button", { name: "Quero vender" }).click();
    await expect(page).toHaveURL(/\/conta\/verificacao$/);
    await expect(page.getByRole("link", { name: "Minhas vendas", exact: true })).toBeVisible();
  }
}

test("Minhas vendas só aparece e abre para uma conta com modo vendedor ativo", async ({ page }) => {
  await entrar(page);
  const acessoSemModoVendedor = await page.evaluate(async () => (await fetch("/api/conta/vendas", { cache: "no-store" })).status);
  expect(acessoSemModoVendedor).toBe(403);
  await page.goto("/conta/vendas");
  await expect(page.getByRole("heading", { name: "Ative o modo vendedor para ver suas vendas" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Minhas vendas", exact: true })).toHaveCount(0);

  await page.goto("/conta/dados");
  await page.getByLabel("CPF").fill(cpfDaExecucao());
  await page.getByRole("button", { name: "Quero vender" }).click();
  await expect(page).toHaveURL(/\/conta\/verificacao$/);
  await page.getByRole("link", { name: "Minhas vendas", exact: true }).click();
  await expect(page).toHaveURL(/\/conta\/vendas$/);
  await expect(page.getByRole("heading", { name: "Minhas vendas" })).toBeVisible();
});

test("lista prioriza o prazo de postagem e não entrega endereço no resumo", async ({ page }) => {
  await entrar(page, true);
  await page.goto("/conta/vendas");
  const linhas = page.getByRole("list", { name: "Vendas por próximo prazo" }).getByRole("link");
  await expect(linhas.nth(0)).toContainText("Venda #4103");
  await expect(linhas.nth(0)).toContainText("Prazo venceu em");
  await expect(linhas.nth(1)).toContainText("Venda #4102");

  const resposta = await page.evaluate(async () => fetch("/api/conta/vendas", { cache: "no-store" }).then((res) => res.json()));
  expect(JSON.stringify(resposta)).not.toContain("Avenida Paulista");
  expect(JSON.stringify(resposta)).not.toContain("João R.");
});

test("venda sem pagamento confirmado não revela endereço; venda paga permite imprimir etiqueta", async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => { document.documentElement.dataset.etiquetaImpressa = "sim"; };
  });
  await entrar(page, true);
  await page.goto("/conta/vendas/venda-4104");
  await expect(page.getByText("Pagamento pendente", { exact: true })).toBeVisible();
  await expect(page.locator("address")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Imprimir etiqueta de endereço" })).toHaveCount(0);
  const vendaPendente = await page.evaluate(async () => fetch("/api/conta/vendas/venda-4104", { cache: "no-store" }).then((resposta) => resposta.json()));
  expect(vendaPendente).not.toHaveProperty("enderecoComprador");
  expect(vendaPendente).not.toHaveProperty("vendedorId");

  await page.goto("/conta/vendas/venda-4102");
  await expect(page.locator("address")).toContainText("João R.");
  await page.getByRole("button", { name: "Imprimir etiqueta de endereço" }).click();
  await expect.poll(() => page.locator("html").getAttribute("data-etiqueta-impressa")).toBe("sim");
  await expect(page.locator("#etiqueta-envio")).toContainText("venda #4102");
});

test("bloqueia venda vencida e explica cancelamento e reembolso", async ({ page }) => {
  await entrar(page, true);
  await page.goto("/conta/vendas/venda-4103");
  await expect(page.getByText(/prazo de postagem venceu/i)).toBeVisible();
  await expect(page.getByRole("button", { name: "Marcar como postado" })).toHaveCount(0);

  await page.goto("/conta/vendas/venda-4096");
  await expect(page.getByText("O pagamento foi devolvido ao comprador.")).toBeVisible();
  await expect(page.getByText(/Motivo do cancelamento:/)).toBeVisible();
  await expect(page.locator("address")).toHaveCount(0);
});

test("exige três fotos da embalagem antes de marcar uma venda como postada", async ({ page }) => {
  await entrar(page, true);
  await page.goto("/conta/vendas/venda-4102");
  const marcar = page.getByRole("button", { name: "Marcar como postado" });
  await expect(marcar).toBeDisabled();

  await page.getByLabel("Enviar fotos da embalagem").setInputFiles([
    { name: "caixa.png", mimeType: "image/png", buffer: Buffer.from([1, 2, 3]) },
    { name: "lateral.png", mimeType: "image/png", buffer: Buffer.from([4, 5, 6]) },
  ]);
  await expect(page.locator("p[role='alert']")).toContainText("três fotos");
  await expect(marcar).toBeDisabled();

  await page.getByLabel("Enviar fotos da embalagem").setInputFiles([
    { name: "caixa.png", mimeType: "image/png", buffer: Buffer.from([1, 2, 3]) },
    { name: "lateral.png", mimeType: "image/png", buffer: Buffer.from([4, 5, 6]) },
    { name: "fundo.png", mimeType: "image/png", buffer: Buffer.from([7, 8, 9]) },
  ]);
  await expect(page.getByText("3 de 3 recebidas.")).toBeVisible();
  await expect(marcar).toBeEnabled();
  await marcar.click();
  await expect(page.getByRole("status")).toContainText("Venda marcada como postada.");
  await expect(page.getByRole("heading", { name: "Venda #4102 Em trânsito" })).toBeVisible();
});

test("exibe sete dias para contestar, mantém custódia durante disputa e libera após conclusão", async ({ page }) => {
  await entrar(page, true);
  await page.goto("/conta/vendas/venda-4099");
  await expect(page.getByText(/prazo de 7 dias/).first()).toBeVisible();
  await expect(page.getByText("Valor protegido", { exact: true })).toBeVisible();

  await page.goto("/conta/vendas/venda-4098");
  await expect(page.getByText("Em disputa", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Repasse bloqueado" })).toBeVisible();
  await expect(page.getByText("Disputa aberta pelo comprador")).toBeVisible();
  await expect(page.getByText("Acompanhe as atualizações pelo e-mail do ticket de suporte.")).toBeVisible();
  await expect(page.getByText("Valor retido", { exact: true }).locator("..")).toContainText(/725(?:,00)?/);

  await page.goto("/conta/vendas/venda-4097");
  await expect(page.getByText("Valor liberado", { exact: true })).toBeVisible();
  await expect(page.getByText(/valor foi liberado para o vendedor/)).toBeVisible();
});
