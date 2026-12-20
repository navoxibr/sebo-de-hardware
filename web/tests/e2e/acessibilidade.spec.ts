import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { MODELO_COM_DADOS, MODELO_SEM_ANUNCIOS, PECA_DISPONIVEL, PECA_VENDIDA, preencherEntrega, simularViaCep } from "./ajudantes";

const ROTAS = [
  "/", "/c/placas-de-video", "/busca?q=rtx", PECA_DISPONIVEL, PECA_VENDIDA, "/p/nvidia-geforce-rtx-3060-12gb-0007", "/carrinho", "/checkout",
  MODELO_COM_DADOS, MODELO_SEM_ANUNCIOS, "/entrar", "/categorias", "/como-testamos",
  "/compra-protegida", "/ajuda", "/termos", "/privacidade", "/sobre", "/ofertas", "/nao-existe", "/vendedor/nanda.garimpa", "/vender", "/vender/anunciar",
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
});

test("chat e formulário de proposta sem violações em desktop e mobile", async ({ page }) => {
  await page.goto("/entrar");
  const email = `axe-mensagens-${Date.now()}@exemplo.com`;
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page).toHaveURL(/\/conta\/pedidos$/);
  await page.goto("/conta/mensagens");
  await expect(page.getByRole("heading", { name: "Mensagens" })).toBeVisible();

  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    await page.setViewportSize(viewport);
    const caixa = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(caixa.violations.map((violacao) => `${violacao.id}: ${violacao.nodes[0]?.target.join(" ")}`), `mensagens em ${viewport.width}px`).toEqual([]);
    await page.getByRole("button", { name: "Fazer proposta" }).click();
    await page.waitForTimeout(250); // aguarda o fade do diálogo antes de medir contraste
    const dialogo = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(dialogo.violations.map((violacao) => `${violacao.id}: ${violacao.nodes[0]?.target.join(" ")}`), `proposta aberta em ${viewport.width}px`).toEqual([]);
    await page.keyboard.press("Escape");
  }
});
