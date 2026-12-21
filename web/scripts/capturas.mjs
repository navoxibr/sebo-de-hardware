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

const PEDIDO = {
  id: "SH8K2M4ABC123",
  criadoEm: "2026-12-17T15:00:00.000Z",
  pagamento: "pix",
  envio: "pac",
  itens: [{ slug: DISP, nome: "Samsung 980 500GB", valor: 14900 }],
  totais: { subtotal: 14900, frete: 2890, desconto: 0, total: 17790 },
  contato: { email: "ana@exemplo.com", nome: "Ana Souza" },
  endereco: "Avenida Paulista, 100 · Bela Vista, São Paulo/SP · CEP 01310-100",
  status: "aguardando-pagamento",
};

const PAGINAS = [
  ["home", "/"],
  ["categorias", "/categorias"],
  ["listagem-placas-de-video", "/c/placas-de-video"],
  ["busca-rtx", "/busca?q=rtx"],
  ["produto", `/p/${DISP}`],
  ["produto-vendido", "/p/fortrek-ps-500w-0079"],
  ["carrinho", "/carrinho", { itens: [DISP] }],
  ["checkout", "/checkout", { itens: [DISP] }],
  ["obrigado", `/pedido/${PEDIDO.id}/obrigado`, { pedidos: [PEDIDO], usuario: { email: "ana@exemplo.com", nome: "Ana Souza" } }],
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

const browser = await chromium.launch(exe ? { executablePath: exe } : {});

for (const [largura, altura] of TAMANHOS) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: altura }, reducedMotion: "reduce" });
  for (const [nome, rota, loja] of PAGINAS) {
    const page = await ctx.newPage();
    await page.addInitScript((v) => localStorage.setItem("sh-loja", v), estado(loja));
    await page.goto(BASE + rota, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `docs/screenshots/${nome}-${largura}.png`, fullPage: true });
    await page.close();
  }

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
  console.log(`screenshots ${largura}px: ${PAGINAS.length + 6}`);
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
await pausa(800);
await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
await page.waitForURL(/obrigado/);
await pausa(2500);
const caminho = await page.video().path();
await ctx.close();
renameSync(caminho, "docs/video/fluxo-de-compra.webm");
await browser.close();
console.log("vídeo: docs/video/fluxo-de-compra.webm");
