import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { randomInt } from "node:crypto";
import type { Pedido } from "@/lib/api/checkout/contrato";
import { MODELO_COM_DADOS, MODELO_SEM_ANUNCIOS, PECA_DISPONIVEL, PECA_VENDIDA, preencherEntrega, simularViaCep } from "./ajudantes";

function cpfDeTeste(): string {
  let base: string;
  do {
    base = String(randomInt(100_000_000, 1_000_000_000));
  } while ([...base].every((digito) => digito === base[0]));

  const gerarDigito = (valor: string, tamanho: number) => {
    const soma = [...valor.slice(0, tamanho)].reduce((total, digito, indice) => total + Number(digito) * (tamanho + 1 - indice), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? "0" : String(resto);
  };

  const primeiro = gerarDigito(base, 9);
  return `${base}${primeiro}${gerarDigito(`${base}${primeiro}`, 10)}`;
}

const ROTAS = [
  "/", "/c/placas-de-video", "/busca?q=rtx", PECA_DISPONIVEL, PECA_VENDIDA, "/carrinho", "/checkout",
  "/entrar", "/categorias", "/como-testamos", "/compra-protegida", "/ajuda", "/termos", "/privacidade", "/sobre", "/ofertas", "/vender", "/vender/anunciar", "/nao-existe",
  "/", "/c/placas-de-video", "/busca?q=rtx", PECA_DISPONIVEL, PECA_VENDIDA,
  "/p/nvidia-geforce-rtx-3060-12gb-0007", MODELO_COM_DADOS, MODELO_SEM_ANUNCIOS,
  "/carrinho", "/checkout", "/entrar", "/categorias", "/como-testamos",
  "/compra-protegida", "/ajuda", "/termos", "/privacidade", "/sobre", "/ofertas",
  "/nao-existe", "/vendedor/nanda.garimpa",
];

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

for (const [nome, viewport] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }]] as const) {
  test.describe(`axe ${nome}`, () => {
    test.use({ viewport });
    for (const rota of ROTAS) {
      test(rota, async ({ page }) => {
        await page.goto(rota);
        await page.waitForLoadState("networkidle");
        const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
      });
    }
  });
}

test("checkout direto com cotação sem violações em desktop e mobile", async ({ page }) => {
  await simularViaCep(page);
  await page.goto(PECA_DISPONIVEL);
  await page.getByRole("button", { name: "Comprar agora" }).click();
  await expect(page).toHaveURL(/\/checkout\/direto$/);
  await preencherEntrega(page);

  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`), `checkout direto em ${viewport.width}px`).toEqual([]);
  }
});
for (const [nome, viewport] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 375, height: 812 }]] as const) {
  test(`axe checador GPU aberto (${nome})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/p/nvidia-geforce-rtx-3060-12gb-0007");
    await page.getByRole("tab", { name: "Compatibilidade" }).click();
    const painel = page.getByRole("tabpanel", { name: "Compatibilidade" });
    await painel.getByRole("spinbutton", { name: "Potência da fonte (W)" }).fill("500");
    await painel.getByRole("checkbox", { name: "8 pinos", exact: true }).check();
    await painel.getByRole("spinbutton", { name: "Espaço no gabinete (mm)" }).fill("242");
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
  });
}

test("estados abertos (gaveta, popover, mega-menu, mini-carrinho) sem violações", async ({ page }) => {
  // O guarda de foco interno do Base UI é um falso positivo conhecido.
  const analisar = async () =>
    (await new AxeBuilder({ page }).withTags(TAGS).disableRules(["aria-hidden-focus"]).analyze()).violations.map((v) => v.id);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/c/placas-de-video");
  await page.getByRole("button", { name: /Todos os filtros/ }).click();
  await page.waitForTimeout(250); // deixa a transição da gaveta terminar antes da leitura de contraste
  expect(await analisar()).toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Condição" }).click();
  expect(await analisar()).toEqual([]);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Categorias" }).first().click();
  await page.waitForTimeout(700); // animação do mega-menu
  expect(await analisar()).toEqual([]);
  await page.keyboard.press("Escape");

  await page.goto(PECA_DISPONIVEL);
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.waitForTimeout(700); // espera a animação do painel terminar (contraste durante o fade dá falso positivo)
  expect(await analisar()).toEqual([]);

  await page.goto(PECA_DISPONIVEL);
  await page.locator('[data-slot="vendedor"]').getByRole("button", { name: "Denunciar anúncio" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.waitForTimeout(250); // espera a transição do diálogo antes de medir contraste
  expect(await analisar()).toEqual([]);

  await page.goto("/vender/anunciar?etapa=7");
  await page.getByRole("button", { name: "Ver página completa" }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Prévia da página do produto" })).toBeVisible();
  await page.waitForTimeout(250);
  expect(await analisar()).toEqual([]);
});

test("áreas da conta sem violações em desktop e mobile", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(`axe-conta-${Date.now()}@exemplo.com`);
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page).toHaveURL(/\/conta\/pedidos$/);
  await page.goto("/conta/dados");
  await page.getByLabel("CPF").fill(cpfDeTeste());
  await page.getByRole("button", { name: "Quero vender" }).click();
  await expect(page).toHaveURL(/\/conta\/verificacao$/);

  const rotasConta = [
    "/conta/pedidos",
    "/conta/salvos",
    "/conta/alertas",
    "/conta/enderecos",
    "/conta/dados",
    "/conta/privacidade",
    "/conta/verificacao",
    "/conta/vendas",
    "/conta/vendas/venda-4102",
  ];
  const pedido: Pedido = {
    id: "pedido-acessibilidade",
    criadoEm: "2026-12-18T12:00:00.000Z",
    demonstracao: true,
    pagamento: "pix",
    statusPagamento: "pago",
    itens: [{ slug: "samsung-980-500gb-0062", nome: "Samsung 980 500GB", valor: 17790, vendedorId: "vendedor-axe", vendedorNome: "Vendedor de demonstração" }],
    grupos: [{ id: "vendedor-axe", vendedorId: "vendedor-axe", vendedorNome: "Vendedor de demonstração", itens: [{ slug: "samsung-980-500gb-0062", nome: "Samsung 980 500GB", valor: 17790, vendedorId: "vendedor-axe", vendedorNome: "Vendedor de demonstração" }], frete: 1500, prazoFrete: "2 a 4 dias úteis" }],
    totais: { subtotal: 17790, frete: 1500, desconto: 0, total: 19290 },
    email: "axe-conta@exemplo.com",
    nome: "Ana Souza",
    endereco: { cep: "01310100", rua: "Avenida Paulista", numero: "100", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" },
    acompanhamento: {
      estado: "entregue",
      historico: [
        { estado: "pago", ocorridoEm: "2026-12-18T12:00:00.000Z" },
        { estado: "enviado", ocorridoEm: "2026-12-19T08:30:00.000Z" },
        { estado: "entregue", ocorridoEm: "2026-12-20T10:15:00.000Z" },
      ],
      rastreio: { codigo: "BR123456789", transportadora: "Correios", url: "https://rastreamento.example/pedido" },
      prazoContestacaoAte: "2027-01-03T23:59:00.000Z",
      podeConfirmarRecebimento: true,
      podeAbrirDisputa: true,
    },
  };
  await page.route(`**/api/conta/pedidos/${pedido.id}`, (route) => route.fulfill({ json: pedido }));
  const novasRotas = [`/conta/pedidos/${pedido.id}`, `/conta/pedidos/${pedido.id}/disputa`];
  const pedidoDisputado: Pedido = {
    ...pedido,
    id: "pedido-acessibilidade-disputa",
    acompanhamento: {
      ...pedido.acompanhamento!,
      estado: "em_disputa",
      disputa: {
        estado: "em_analise",
        criadaEm: "2026-12-20T10:15:00.000Z",
        motivo: "item_diferente",
        descricao: "O item recebido não corresponde ao anúncio.",
        anexos: [{ id: "anexo-axe", nome: "abertura.mp4", tipo: "video/mp4", tamanho: 12000 }],
      },
    },
  };
  await page.route(`**/api/conta/pedidos/${pedidoDisputado.id}`, (route) => route.fulfill({ json: pedidoDisputado }));
  novasRotas.push(`/conta/pedidos/${pedidoDisputado.id}`);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    for (const rota of [...rotasConta, ...novasRotas]) {
      await page.goto(rota);
      await page.waitForLoadState("networkidle");
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`), `${rota} em ${viewport.width}px`).toEqual([]);
    }
  }
});
