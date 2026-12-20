import { mkdir, writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { simularViaCep } from "./ajudantes";

function emailDaExecucao(sufixo = "") {
  const titulo = test.info().title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `verificacao-${titulo}${sufixo}@exemplo.com`;
}

function cpfDaExecucao(): string {
  const titulo = `${test.info().title}:${test.info().parallelIndex}`;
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

async function entrar(page: Page, email = emailDaExecucao()) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page).toHaveURL(/\/conta\/pedidos$/);
  return email;
}

async function ativarModoVendedor(page: Page, email = emailDaExecucao(), cpf = cpfDaExecucao()) {
  await entrar(page, email);
  await page.goto("/conta/dados");
  await page.getByLabel("CPF").fill(cpf);
  await page.getByRole("button", { name: "Quero vender" }).click();
  await expect(page).toHaveURL(/\/conta\/verificacao$/);
  await expect(page.getByRole("link", { name: "Verificação", exact: true })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await simularViaCep(page);
});

test("CPF tem máscara, rejeita inválido e informa quando já pertence a outra conta", async ({ page }) => {
  const primeiroEmail = emailDaExecucao("-primeira");
  const cpfUsado = cpfDaExecucao();
  await entrar(page, primeiroEmail);
  await page.goto("/conta/dados");
  const cpf = page.getByLabel("CPF");
  await cpf.fill("11111111111");
  await cpf.blur();
  await expect(page.getByText("CPF inválido. Confira os 11 números.")).toBeVisible();
  await cpf.fill(cpfUsado);
  await expect(cpf).toHaveValue(`${cpfUsado.slice(0, 3)}.${cpfUsado.slice(3, 6)}.${cpfUsado.slice(6, 9)}-${cpfUsado.slice(9)}`);
  await page.getByRole("button", { name: "Salvar dados" }).click();
  await expect(page.getByText("Dados salvos.")).toBeVisible();

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL("/");
  await entrar(page, emailDaExecucao("-segunda"));
  await page.goto("/conta/dados");
  await page.getByLabel("CPF").fill(cpfUsado);
  await page.getByRole("button", { name: "Salvar dados" }).click();
  await expect(page.getByText("Este CPF já está associado a outra conta.")).toBeVisible();
});

test("Quero vender ativa o modo na mesma conta e abre a verificação", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await entrar(page);
  await page.goto("/conta/dados");
  await page.getByLabel("CPF").fill(cpfDaExecucao());
  await page.getByRole("button", { name: "Quero vender" }).click();
  await expect(page).toHaveURL(/\/conta\/verificacao$/);
  await expect(page.getByRole("heading", { name: "Verificação de identidade" })).toBeVisible();
  await expect(page.getByText("Pendente", { exact: true })).toBeVisible();
  await expect(page.getByText(/publicar anúncios e solicitar saques/)).toBeVisible();
  const linkVerificacao = page.getByRole("link", { name: "Verificação", exact: true });
  await expect(linkVerificacao).toBeVisible();
  await expect.poll(() => linkVerificacao.evaluate((link) => {
    const menu = link.closest("ul");
    if (!menu) return false;
    const item = link.getBoundingClientRect();
    const caixa = menu.getBoundingClientRect();
    return item.left >= caixa.left && item.right <= caixa.right;
  })).toBe(true);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test("status pendente, em análise, aprovado e reprovado têm conteúdo e bloqueios coerentes", async ({ page }) => {
  let statusResposta = {
    status: "pendente",
    motivo: null as string | null,
    documentos: { documento: false, selfie: false },
    cpfVerificado: false,
  };
  const cpfUsado = cpfDaExecucao();
  await page.route("**/api/conta/verificacao", async (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() === "GET" && url.pathname === "/api/conta/verificacao") {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(statusResposta) });
      return;
    }
    await route.continue();
  });
  await ativarModoVendedor(page, emailDaExecucao(), cpfUsado);

  await expect(page.getByText("Pendente", { exact: true })).toBeVisible();
  await expect(page.getByText(/publicar anúncios e solicitar saques/)).toBeVisible();

  statusResposta = { ...statusResposta, status: "em_analise", documentos: { documento: true, selfie: true } };
  await page.reload();
  await expect(page.getByText("Em análise", { exact: true })).toBeVisible();
  await expect(page.getByText("Arquivo recebido").first()).toBeVisible();

  statusResposta = { ...statusResposta, status: "aprovado", cpfVerificado: true };
  await page.reload();
  await expect(page.getByText("Aprovado", { exact: true })).toBeVisible();
  await expect(page.getByText("Identidade aprovada")).toBeVisible();
  await expect(page.getByText(/publicar anúncios e solicitar saques/)).toHaveCount(0);
  await expect(page.getByLabel("CPF")).toHaveValue(`***.***.***-${cpfUsado.slice(-2)}`);

  statusResposta = { ...statusResposta, status: "reprovado", motivo: "A imagem do documento ficou desfocada.", cpfVerificado: false };
  await page.reload();
  await expect(page.getByText("Reprovado", { exact: true })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "Verificação reprovada" })).toContainText("Motivo: A imagem do documento ficou desfocada.");
  await expect(page.getByRole("button", { name: "Enviar novamente para análise" })).toBeVisible();
});

test("recusa arquivo acima de 10 MB antes do envio", async ({ page }, testInfo) => {
  await ativarModoVendedor(page);
  const documentoGrande = testInfo.outputPath("documento-acima-do-limite.png");
  await mkdir(testInfo.outputDir, { recursive: true });
  await writeFile(documentoGrande, Buffer.alloc(10 * 1024 * 1024 + 1));
  await page.getByLabel("Documento de identidade").setInputFiles(documentoGrande);
  await expect(page.getByText("O arquivo precisa ter até 10 MB.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviar documentos" })).toBeDisabled();
});

test("envia documento e selfie, mostra progresso e pede análise", async ({ page }) => {
  await ativarModoVendedor(page);
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(1024 * 1024)]);
  await page.getByLabel("Documento de identidade").setInputFiles({ name: "documento.png", mimeType: "image/png", buffer: png });
  await page.getByLabel("Selfie").setInputFiles({ name: "selfie.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Enviar documentos" }).click();
  await expect(page.getByText("Em análise", { exact: true })).toBeVisible();
  await expect(page.getByText("Arquivo recebido")).toHaveCount(2);
  const estado = await page.evaluate(() => JSON.stringify(localStorage));
  expect(estado).not.toContain("documento.png");
  expect(estado).not.toContain("selfie.png");
});

test("envio rejeitado informa o erro e não guarda arquivo no localStorage", async ({ page }) => {
  await ativarModoVendedor(page);
  await page.route("**/api/conta/verificacao/mock-upload**", (route) => route.fulfill({
    status: 400,
    json: { erro: "O arquivo enviado não corresponde ao formato escolhido. Escolha outro arquivo.", codigo: "arquivo-invalido" },
  }));
  const arquivoInvalido = { name: "documento.png", mimeType: "image/png", buffer: Buffer.from("arquivo sem assinatura PNG") };
  await page.getByLabel("Documento de identidade").setInputFiles(arquivoInvalido);
  await page.getByLabel("Selfie").setInputFiles({ name: "selfie.png", mimeType: "image/png", buffer: arquivoInvalido.buffer });
  await page.getByRole("button", { name: "Enviar documentos" }).click();
  await expect(page.getByText(/formato escolhido/)).toBeVisible();
  const estado = await page.evaluate(() => JSON.stringify(localStorage));
  expect(estado).not.toContain("documento.png");
  expect(estado).not.toContain("selfie.png");
});
