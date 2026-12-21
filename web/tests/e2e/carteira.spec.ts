import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { randomInt, randomUUID } from "node:crypto";
import { gerarCsvCarteira } from "../../lib/carteira/csv";
import type { CarteiraResposta } from "../../lib/carteira/contrato";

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
  const email = `carteira-${randomUUID()}@exemplo.com`;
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

function carteiraFixture({ verificada = true, chavePix = { tipo: "cpf" as const, mascarada: "***.***.***-25" } }: { verificada?: boolean; chavePix?: CarteiraResposta["chavePix"] } = {}): CarteiraResposta {
  return {
    dadosDemonstracao: true,
    verificacao: { status: verificada ? "aprovado" : "pendente", motivo: null, cpfVerificado: verificada },
    chavePix,
    saldos: { disponivel: 68_710, aLiberar: 96_990, previsaoLiberacao: "2026-12-25T12:00:00.000Z", bloqueadoPorDisputa: 72_500, disputaAberta: true, sacado: 39_900 },
    lancamentos: [{
      id: "mov-teste-venda",
      data: "2026-12-19T12:00:00.000Z",
      descricao: "Venda #4102 · Processador AMD Ryzen 5",
      tipo: "venda",
      status: "em_analise",
      valor: 42_500,
      disputaId: null,
      composicao: { preco: 42_500, comissao: -3_400, taxaPix: -210, liquido: 38_890 },
    }],
    pagina: 1,
    totalPaginas: 1,
    totalItens: 1,
    itensPorPagina: 5,
  };
}

async function mockCarteira(page: Page, fixture: CarteiraResposta | (() => CarteiraResposta)) {
  await page.route("**/api/conta/carteira?page=*", (route) => route.fulfill({ json: typeof fixture === "function" ? fixture() : fixture }));
}

test("carteira bloqueia chave e saque até a aprovação do CPF", async ({ page }) => {
  await entrarVendedor(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/conta/carteira");
  await expect(page.getByRole("heading", { name: "Carteira" })).toBeVisible();
  await expect(page.getByText("A liberar")).toBeVisible();
  await expect(page.getByText(/Previsão:/)).toBeVisible();
  await expect(page.getByText("Você poderá solicitar saques quando a verificação de identidade for aprovada.")).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Cadastrar CPF como chave Pix/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Continuar verificação" })).toHaveCount(1);
  const cadastroBloqueado = await page.request.post("/api/conta/carteira/chave-pix", { data: { tipo: "cpf" } });
  expect(cadastroBloqueado.status()).toBe(403);
  const saqueBloqueado = await page.request.post("/api/conta/carteira/saques", { headers: { "Idempotency-Key": randomUUID() }, data: { valor: 100 } });
  expect(saqueBloqueado.status()).toBe(403);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.setViewportSize({ width: 768, height: 900 });
  await expect(page.getByRole("list", { name: "Movimentações da carteira" })).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(768);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("list", { name: "Movimentações da carteira" })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(1440);
});

test("cadastra CPF verificado sem enviar a chave completa ao navegador", async ({ page }) => {
  await entrarVendedor(page);
  let comChave = carteiraFixture({ chavePix: null });
  await mockCarteira(page, () => comChave);
  let corpoPedido = "";
  await page.route("**/api/conta/carteira/chave-pix", async (route) => {
    corpoPedido = route.request().postData() ?? "";
    comChave = { ...comChave, chavePix: { tipo: "cpf", mascarada: "***.***.***-25" } };
    await route.fulfill({ status: 201, json: { estado: "ativa", chavePix: comChave.chavePix } });
  });
  await page.goto("/conta/carteira");
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
  await page.getByRole("button", { name: "Cadastrar CPF como chave Pix" }).click();
  await expect(page.getByText("***.***.***-25")).toBeVisible();
  expect(corpoPedido).toBe('{"tipo":"cpf"}');
  const respostas = await page.evaluate(async () => Promise.all([
    fetch("/api/conta/carteira?page=1", { cache: "no-store" }).then((resposta) => resposta.text()),
  ]));
  expect(respostas.join(" ")).not.toContain("52998224725");
});

test("confirma por código quando a resposta do serviço pede uma etapa extra", async ({ page }) => {
  await entrarVendedor(page);
  let dados = carteiraFixture({ chavePix: null });
  await mockCarteira(page, () => dados);
  let codigoRecebido = "";
  await page.route("**/api/conta/carteira/chave-pix", (route) => route.fulfill({ status: 202, json: { estado: "confirmacao_pendente", desafioId: "desafio-chave" } }));
  await page.route("**/api/conta/carteira/chave-pix/confirmacao", async (route) => {
    codigoRecebido = route.request().postData() ?? "";
    dados = { ...dados, chavePix: { tipo: "cpf", mascarada: "***.***.***-25" } };
    await route.fulfill({ status: 200, json: { estado: "ativa", chavePix: dados.chavePix } });
  });
  await page.goto("/conta/carteira");
  await page.getByRole("button", { name: "Cadastrar CPF como chave Pix" }).click();
  await page.getByLabel("Código de confirmação").fill("123456");
  await page.getByRole("button", { name: "Confirmar chave Pix" }).click();
  await expect(page.getByText("***.***.***-25")).toBeVisible();
  expect(codigoRecebido).toBe('{"desafioId":"desafio-chave","codigo":"123456"}');
});

test("recusa um valor acima do saldo sem enviar saque", async ({ page }) => {
  await entrarVendedor(page);
  await mockCarteira(page, carteiraFixture());
  let pedidos = 0;
  await page.route("**/api/conta/carteira/saques", async (route) => {
    pedidos += 1;
    await route.fulfill({ status: 202, json: { id: "saque-teste", valor: 1, status: "em_processamento", criadoEm: new Date().toISOString() } });
  });
  await page.goto("/conta/carteira");
  await page.getByLabel("Valor do saque").fill("1000");
  await page.getByRole("button", { name: "Revisar saque" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "supera o saldo disponível" })).toBeVisible();
  expect(pedidos).toBe(0);
});

test("reutiliza a chave idempotente ao repetir uma chamada que falhou", async ({ page }) => {
  await entrarVendedor(page);
  await mockCarteira(page, carteiraFixture());
  const chaves: string[] = [];
  let tentativas = 0;
  await page.route("**/api/conta/carteira/saques", async (route) => {
    tentativas += 1;
    chaves.push(route.request().headers()["idempotency-key"] ?? "");
    if (tentativas === 1) {
      await route.fulfill({ status: 503, json: { erro: "O serviço de saque está indisponível. Tente novamente." } });
    } else {
      await route.fulfill({ status: 202, json: { id: "saque-teste", valor: 12_500, status: "em_processamento", criadoEm: new Date().toISOString() } });
    }
  });
  await page.goto("/conta/carteira");
  await page.getByLabel("Valor do saque").fill("125,00");
  await page.getByRole("button", { name: "Revisar saque" }).click();
  const confirmar = page.getByRole("dialog").getByRole("button", { name: "Confirmar saque" });
  await confirmar.click();
  await expect(page.getByRole("dialog").getByRole("alert").filter({ hasText: "indisponível" })).toBeVisible();
  await confirmar.click();
  await expect(page.getByRole("status").filter({ hasText: "Estado: em processamento" })).toBeVisible();
  expect(tentativas).toBe(2);
  expect(chaves[0]).toMatch(/^[0-9a-f-]{36}$/i);
  expect(chaves[1]).toBe(chaves[0]);
});

test("um clique duplo gera somente um pedido de saque", async ({ page }) => {
  await entrarVendedor(page);
  await mockCarteira(page, carteiraFixture());
  let pedidos = 0;
  await page.route("**/api/conta/carteira/saques", async (route) => {
    pedidos += 1;
    await new Promise((resolver) => setTimeout(resolver, 100));
    await route.fulfill({ status: 202, json: { id: "saque-teste", valor: 5_000, status: "em_processamento", criadoEm: new Date().toISOString() } });
  });
  await page.goto("/conta/carteira");
  await page.getByLabel("Valor do saque").fill("50,00");
  await page.getByRole("button", { name: "Revisar saque" }).click();
  const confirmar = page.getByRole("dialog").getByRole("button", { name: "Confirmar saque" });
  await confirmar.evaluate((botao) => {
    botao.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    botao.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
  await expect(page.getByRole("status").filter({ hasText: "Estado: em processamento" })).toBeVisible();
  expect(pedidos).toBe(1);
});

test("CSV do servidor tem BOM, usa ponto e vírgula e neutraliza fórmulas", async ({ page }) => {
  await entrarVendedor(page);
  const resposta = await page.request.get("/api/conta/carteira/exportacao");
  expect(resposta.status()).toBe(200);
  expect(resposta.headers()["content-type"]).toContain("text/csv; charset=utf-8");
  expect(resposta.headers()["content-disposition"]).toContain("extrato-carteira.csv");
  const exportacao = await resposta.text();
  expect(exportacao.charCodeAt(0)).toBe(0xfeff);
  expect(exportacao).toContain("Venda #4102");

  const csv = gerarCsvCarteira(["=HYPERLINK(\"https://exemplo.invalid\")", "+cmd", "@SUM(A1:A2)"].map((descricao, indice) => ({
    id: `mov-malicioso-${indice}`,
    data: "2026-12-20T12:00:00.000Z",
    descricao,
    tipo: "ajuste" as const,
    status: "concluido" as const,
    valor: -500,
    disputaId: null,
    composicao: null,
  })));
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain(";");
  expect(csv).toContain("\"'=HYPERLINK(\"\"https://exemplo.invalid\"\")\"");
  expect(csv).toContain("\"'+cmd\"");
  expect(csv).toContain("\"'@SUM(A1:A2)\"");
  expect(csv).toContain("\"'-500\"");
});
