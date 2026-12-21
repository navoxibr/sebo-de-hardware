// Gera os screenshots finais (375, 768, 1440), telas protegidas de conta e o vídeo de compra.
// Uso: pnpm build && pnpm start -p 4701 &  então  node scripts/capturas.mjs
// Se o Chromium do Playwright não estiver instalado: PLAYWRIGHT_CHROMIUM_PATH=/caminho/do/chrome
import { chromium } from "@playwright/test";
import { mkdirSync, renameSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:4701";
const exe = process.env.PLAYWRIGHT_CHROMIUM_PATH;
const DISP = "samsung-980-500gb-0062";

const estado = (extra = {}) =>
  JSON.stringify({
    state: { itens: [], salvos: [], alertas: {}, pedidos: [], enderecos: [], usuario: null, ...extra },
    version: 0,
  });

const PAGINAS = [
  ["home", "/"],
  ["categorias", "/categorias"],
  ["listagem-placas-de-video", "/c/placas-de-video"],
  ["busca-rtx", "/busca?q=rtx"],
  ["produto", `/p/${DISP}`],
  ["produto-vendido", "/p/fortrek-ps-500w-0079"],
  ["carrinho", "/carrinho", { itens: [DISP] }],
  ["checkout", "/checkout", { itens: [DISP] }],
  ["entrar", "/entrar"],
  ["como-testamos", "/como-testamos"],
  ["compra-protegida", "/compra-protegida"],
  ["termos", "/termos"],
  ["privacidade", "/privacidade"],
  ["ajuda", "/ajuda"],
  ["sobre", "/sobre"],
  ["ofertas", "/ofertas"],
  ["nao-encontrada", "/nao-existe"],
];

const TAMANHOS = [[375, 812], [768, 1024], [1440, 900]];

const viacep = (page) =>
  page.route("https://viacep.com.br/**", (r) =>
    r.fulfill({ json: { logradouro: "Avenida Paulista", bairro: "Bela Vista", localidade: "São Paulo", uf: "SP" } }),
  );

async function preencherCheckout(page) {
  await page.getByLabel("E-mail").fill("ana@exemplo.com");
  await page.getByLabel("Nome completo").fill("Ana Souza");
  await page.getByLabel("CPF").fill("52998224725");
  await page.getByLabel("CEP").fill("01310100");
  await page.getByLabel("Número").fill("100");
  const grupos = page.getByRole("radiogroup", { name: /Entrega de/ });
  await page.waitForFunction(() => {
    const envioDireto = [...document.querySelectorAll("span")].some((elemento) => elemento.textContent?.trim() === "Envio direto");
    const grupoFrete = document.querySelector('[role="radiogroup"][aria-label^="Entrega de"]');
    const botao = [...document.querySelectorAll("button")].find((elemento) => elemento.textContent?.includes("Finalizar compra · R$"));
    return Boolean(envioDireto || grupoFrete || botao);
  });
  for (let indice = 0; indice < await grupos.count(); indice += 1) {
    const resposta = page.waitForResponse((item) => item.url().includes("/api/checkout/cotacao") && item.request().method() === "POST");
    await grupos.nth(indice).getByRole("radio").first().click();
    await resposta;
    await grupos.nth(indice).waitFor({ state: "visible" });
  }
}

const browser = await chromium.launch(exe ? { executablePath: exe } : {});

for (const [largura, altura] of TAMANHOS) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: altura }, reducedMotion: "reduce" });
  for (const [nome, rota, loja] of PAGINAS) {
    const page = await ctx.newPage();
    await viacep(page);
    await page.addInitScript((v) => localStorage.setItem("sh-loja", v), estado(loja));
    await page.goto(BASE + rota, { waitUntil: "networkidle" });
    if (rota === "/checkout") await preencherCheckout(page);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `docs/screenshots/${nome}-${largura}.png`, fullPage: true });
    if (rota === "/checkout") {
      await page.getByRole("button", { name: /Finalizar compra · R\$/ }).click();
      await page.waitForURL(/\/pedido\/.+\/obrigado$/);
      await page.getByRole("heading", { name: /Obrigado/ }).waitFor({ state: "visible" });
      await page.getByRole("heading", { name: "Pague com Pix" }).waitFor({ state: "visible" });
      await page.waitForTimeout(300);
      await page.screenshot({ path: `docs/screenshots/obrigado-${largura}.png`, fullPage: true });
    }
    await page.close();
  }

  const direto = await ctx.newPage();
  await viacep(direto);
  await direto.addInitScript((v) => localStorage.setItem("sh-loja", v), estado());
  await direto.goto(BASE + `/p/${DISP}`, { waitUntil: "networkidle" });
  await direto.locator("button:visible").filter({ hasText: "Comprar agora" }).click();
  await direto.waitForURL(/\/checkout\/direto$/);
  await preencherCheckout(direto);
  await direto.waitForTimeout(500);
  await direto.screenshot({ path: `docs/screenshots/checkout-direto-${largura}.png`, fullPage: true });
  await direto.getByRole("button", { name: /Finalizar compra · R\$/ }).click();
  await direto.waitForURL(/\/pedido\/.+\/obrigado$/);
  await direto.getByRole("heading", { name: "Pague com Pix" }).waitFor({ state: "visible" });
  await direto.waitForTimeout(300);
  await direto.screenshot({ path: `docs/screenshots/obrigado-direto-${largura}.png`, fullPage: true });
  await direto.close();

  const conta = await ctx.newPage();
  const email = `captura-${largura}@exemplo.com`;
  await conta.goto(BASE + "/entrar", { waitUntil: "networkidle" });
  await conta.evaluate((emailLegado) => localStorage.setItem("sh-loja", JSON.stringify({
    state: {
      itens: [],
      usuario: { email: emailLegado, nome: "Ana Souza" },
      enderecos: [{ id: "captura-casa", apelido: "Casa", cep: "01310-100", rua: "Avenida Paulista", numero: "100", complemento: "", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" }],
      salvos: ["samsung-980-500gb-0062"],
      alertas: { "samsung-980-500gb-0062": emailLegado },
    },
    version: 0,
  })), email);
  await conta.reload({ waitUntil: "networkidle" });
  await conta.getByLabel("E-mail").fill(email);
  await conta.getByRole("button", { name: "Enviar código" }).click();
  await conta.waitForSelector('input[aria-label="Código de 6 números"]');
  await conta.screenshot({ path: `docs/screenshots/entrar-codigo-${largura}.png`, fullPage: true });
  await conta.getByLabel("Código de 6 números").fill("123456");
  await conta.waitForURL(/\/conta\/pedidos$/);
  await conta.waitForTimeout(300);
  await conta.screenshot({ path: `docs/screenshots/conta-pedidos-${largura}.png`, fullPage: true });

  const idPedidoCaptura = "pedido-captura-54";
  const pedidoCaptura = {
    id: idPedidoCaptura,
    criadoEm: "2026-12-18T12:00:00.000Z",
    demonstracao: true,
    pagamento: "pix",
    statusPagamento: "pago",
    itens: [{ slug: DISP, nome: "Samsung 980 500GB", valor: 17790, vendedorId: "vendedor-captura", vendedorNome: "Vendedor de demonstração" }],
    grupos: [{ id: "vendedor-captura", vendedorId: "vendedor-captura", vendedorNome: "Vendedor de demonstração", itens: [{ slug: DISP, nome: "Samsung 980 500GB", valor: 17790, vendedorId: "vendedor-captura", vendedorNome: "Vendedor de demonstração" }], frete: 1500, prazoFrete: "2 a 4 dias úteis" }],
    totais: { subtotal: 17790, frete: 1500, desconto: 0, total: 19290 },
    email: email,
    nome: "Ana Souza",
    endereco: { cep: "01310100", rua: "Avenida Paulista", numero: "100", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" },
    acompanhamento: {
      estado: "entregue",
      historico: [
        { estado: "aguardando_pagamento", ocorridoEm: "2026-12-18T12:00:00.000Z" },
        { estado: "pago", ocorridoEm: "2026-12-18T12:10:00.000Z" },
        { estado: "enviado", ocorridoEm: "2026-12-19T08:30:00.000Z", motivo: "A transportadora recebeu a peça." },
        { estado: "entregue", ocorridoEm: "2026-12-20T10:15:00.000Z" },
      ],
      rastreio: { codigo: "BR123456789", transportadora: "Correios", url: "https://rastreamento.example/pedido" },
      prazoContestacaoAte: "2027-01-03T23:59:00.000Z",
      podeConfirmarRecebimento: true,
      podeAbrirDisputa: true,
    },
  };
  await conta.route(`**/api/conta/pedidos/${idPedidoCaptura}`, (route) => route.fulfill({ json: pedidoCaptura }));
  await conta.goto(`${BASE}/conta/pedidos/${idPedidoCaptura}`, { waitUntil: "networkidle" });
  await conta.waitForSelector("text=Rastreio");
  await conta.screenshot({ path: `docs/screenshots/pedido-detalhe-${largura}.png`, fullPage: true });
  await conta.goto(`${BASE}/conta/pedidos/${idPedidoCaptura}/disputa`, { waitUntil: "networkidle" });
  await conta.waitForSelector("text=Abrir disputa");
  await conta.screenshot({ path: `docs/screenshots/pedido-disputa-${largura}.png`, fullPage: true });
  for (const [nome, rota] of [
    ["conta-dados", "/conta/dados"],
    ["conta-enderecos", "/conta/enderecos"],
    ["conta-salvos", "/conta/salvos"],
    ["conta-alertas", "/conta/alertas"],
    ["conta-privacidade", "/conta/privacidade"],
  ]) {
    await conta.goto(BASE + rota, { waitUntil: "networkidle" });
    await conta.waitForTimeout(200);
    await conta.screenshot({ path: `docs/screenshots/${nome}-${largura}.png`, fullPage: true });
  }
  await conta.close();
  await ctx.close();
  console.log(`screenshots ${largura}px: ${PAGINAS.length + 10}`);
  console.log(`screenshots ${largura}px: ${PAGINAS.length + 9}`);
}

// Vídeo do fluxo de compra completo
mkdirSync("docs/video", { recursive: true });
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: "docs/video/tmp", size: { width: 1440, height: 900 } },
});
const page = await ctx.newPage();
await viacep(page);
const pausa = (ms = 900) => page.waitForTimeout(ms);
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await pausa(1800);
await page.getByRole("navigation", { name: "Categorias" }).getByRole("link", { name: "Armazenamento" }).click();
await page.waitForURL(/c\/armazenamento/);
await pausa();
await page.getByRole("complementary", { name: "Filtros" }).getByText("Bom", { exact: true }).click();
await pausa(1200);
await page.goto(BASE + `/p/${DISP}`, { waitUntil: "networkidle" });
await pausa(1200);
await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
await pausa(1800);
await page.getByRole("dialog").getByRole("link", { name: "Finalizar compra" }).click();
await page.waitForURL(/checkout/);
await pausa(800);
await page.getByLabel("E-mail").fill("ana@exemplo.com");
await page.getByLabel("Nome completo").fill("Ana Souza");
await page.getByLabel("CPF").fill("52998224725");
await page.getByLabel("CEP").fill("01310100");
await pausa(1000);
await page.getByLabel("Número").fill("100");
const gruposFrete = page.getByRole("radiogroup", { name: /Entrega de/ });
await gruposFrete.first().waitFor({ state: "visible" });
for (let indice = 0; indice < await gruposFrete.count(); indice += 1) {
  const resposta = page.waitForResponse((item) => item.url().includes("/api/checkout/cotacao") && item.request().method() === "POST");
  await gruposFrete.nth(indice).getByRole("radio").first().click();
  await resposta;
  await gruposFrete.nth(indice).waitFor({ state: "visible" });
}
await pausa(800);
await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
await page.waitForURL(/obrigado/);
await page.getByRole("heading", { name: /Obrigado/ }).waitFor({ state: "visible" });
await page.getByRole("heading", { name: "Pague com Pix" }).waitFor({ state: "visible" });
await pausa(2500);
const caminho = await page.video().path();
await ctx.close();
renameSync(caminho, "docs/video/fluxo-de-compra.webm");
await browser.close();
console.log("vídeo: docs/video/fluxo-de-compra.webm");
