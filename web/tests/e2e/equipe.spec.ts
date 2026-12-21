import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const emailEquipeTeste = "equipe@teste.local";
const senhaEquipeTeste = "credencial-de-equipe-e2e";
const tagsAxe = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

async function entrarEquipe(page: Page) {
  await page.goto("/admin/entrar");
  await page.getByLabel("E-mail").fill(emailEquipeTeste);
  await page.getByLabel("Senha").fill(senhaEquipeTeste);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

async function revisarAcao(
  page: Page,
  motivo: string,
  campoMotivo = "Motivo da decisão",
  botaoRevisar = "Revisar decisão",
  botaoConfirmar = "Confirmar decisão",
) {
  await page.getByLabel(campoMotivo).fill(motivo);
  await page.getByRole("button", { name: botaoRevisar }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: botaoConfirmar }).click();
}

test.describe("painel da equipe", () => {
  test.describe.configure({ mode: "serial" });

  test("mantém o acesso separado da sessão de cliente e não indexa o painel", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/entrar$/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    await page.context().addCookies([{ name: "sebo_sessao", value: "token-de-cliente", url: "http://localhost:4700", httpOnly: true, sameSite: "Lax" }]);
    const lista = await page.request.get("/api/equipe/anuncios");
    expect(lista.status()).toBe(401);
    const acao = await page.evaluate(async () => {
      const resposta = await fetch("/api/equipe/anuncios/an-501/decisao", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ acao: "aprovar", motivo: "Decisão de teste sem sessão." }),
      });
      return resposta.status;
    });
    expect(acao).toBe(401);
    const robots = await page.request.get("/robots.txt");
    expect(await robots.text()).toContain("Disallow: /admin");
  });

  test("filtra pela URL e aprova com motivo e responsável registrado", async ({ page }) => {
    await entrarEquipe(page);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await page.goto("/admin?q=RTX&estado=em_revisao");
    await expect(page.getByRole("link", { name: "Placa de vídeo RTX 3060 12GB" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Processador Ryzen 5 5600" })).toHaveCount(0);

    await page.goto("/admin/anuncios/an-501");
    const campoMotivo = page.getByLabel("Motivo da decisão");
    await campoMotivo.fill("Curta");
    await page.getByRole("button", { name: "Revisar decisão" }).click();
    expect(await campoMotivo.evaluate((campo: HTMLTextAreaElement) => campo.validity.tooShort)).toBe(true);
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await revisarAcao(page, "Ficha conferida e campos obrigatórios preenchidos pelo vendedor.");
    await expect(page.getByRole("status")).toContainText("Equipe E2E");
    await expect(page.getByRole("heading", { name: "Histórico de decisões" })).toBeVisible();
    await expect(page.getByText("Ficha conferida e campos obrigatórios preenchidos pelo vendedor.")).toBeVisible();
  });

  test("reprova e suspende anúncios apenas com motivo", async ({ page }) => {
    await entrarEquipe(page);
    await page.goto("/admin/anuncios/an-502");
    await page.getByLabel("Decisão", { exact: true }).selectOption("reprovar");
    await revisarAcao(page, "O vendedor precisa corrigir a ficha do estado de conservação.");
    await expect(page.getByText("Reprovado", { exact: true }).first()).toBeVisible();

    await page.goto("/admin/anuncios/an-505");
    await expect(page.getByRole("button", { name: "Revisar decisão" })).toBeVisible();
    await revisarAcao(page, "A equipe recebeu evidência de que a peça foi anunciada incorretamente.");
    await expect(page.getByText("Suspenso", { exact: true }).first()).toBeVisible();
  });

  test("analisa uma denúncia com justificativa", async ({ page }) => {
    await entrarEquipe(page);
    await page.goto("/admin/denuncias");
    await page.getByRole("link", { name: "Fonte Corsair CX550 550W" }).click();
    await expect(page.getByRole("heading", { name: "Relato recebido" })).toBeVisible();
    await page.getByLabel("Decisão", { exact: true }).selectOption("confirmar");
    await revisarAcao(page, "A comparação confirmou divergência entre a etiqueta e o anúncio.");
    await expect(page.getByRole("heading", { name: "Histórico de decisões" })).toBeVisible();
    await expect(page.getByText("Denúncia confirmada · Equipe E2E", { exact: true })).toBeVisible();
  });

  test("mostra o histórico como texto seguro e rejeita reembolso acima do retido", async ({ page }) => {
    await entrarEquipe(page);
    await page.goto("/admin/disputas/dp-901");
    const textoHtml = "<img src=x onerror=alert(1)> Este texto do ticket deve aparecer como texto simples.";
    await expect(page.getByText(textoHtml)).toBeVisible();
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Histórico do pedido" })).toBeVisible();

    const status = await page.evaluate(async () => {
      const resposta = await fetch("/api/equipe/disputas/dp-901/decisao", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ resultado: "reembolso_parcial", valorReembolsoCentavos: 999999, motivo: "Valor de teste acima do retido." }),
      });
      return resposta.status;
    });
    expect(status).toBe(422);
  });

  test("resolve disputas com reembolso parcial, integral e sem reembolso", async ({ page }) => {
    await entrarEquipe(page);
    await page.goto("/admin/disputas/dp-901");
    await page.getByLabel("Resolução", { exact: true }).selectOption("reembolso_parcial");
    await page.getByLabel("Valor do reembolso (R$)").fill("500.00");
    await page.getByLabel("Motivo da resolução").fill("O anúncio omitiu diferença confirmada pelas evidências anexadas.");
    await page.getByRole("button", { name: "Revisar resolução" }).click();
    await expect(page.getByRole("dialog")).toContainText("R$ 500,00");
    await page.getByRole("button", { name: "Confirmar resolução" }).click();
    await expect(page.getByRole("heading", { name: "Resolução registrada" })).toBeVisible();
    await expect(page.getByText("Decidida por Equipe E2E")).toBeVisible();

    await page.goto("/admin/disputas/dp-902");
    await page.getByLabel("Resolução", { exact: true }).selectOption("reembolso_integral");
    await page.getByLabel("Motivo da resolução").fill("A falha descrita foi confirmada nas evidências do pedido.");
    await revisarAcao(page, "A falha descrita foi confirmada nas evidências do pedido.", "Motivo da resolução", "Revisar resolução", "Confirmar resolução");
    await expect(page.getByRole("heading", { name: "Resolução registrada" })).toBeVisible();

    await page.goto("/admin/disputas/dp-903");
    await page.getByLabel("Resolução", { exact: true }).selectOption("sem_reembolso");
    await page.getByLabel("Motivo da resolução").fill("A divergência não foi confirmada nos dados disponíveis.");
    await revisarAcao(page, "A divergência não foi confirmada nos dados disponíveis.", "Motivo da resolução", "Revisar resolução", "Confirmar resolução");
    await expect(page.getByRole("heading", { name: "Resolução registrada" })).toBeVisible();
  });

  test("confirma regras e cupons mostrando os valores antes e depois", async ({ page }) => {
    await entrarEquipe(page);
    await page.goto("/admin/regras");
    await page.getByLabel("Desconto Pix (%)").fill("12");
    await page.getByLabel("Motivo da alteração").fill("Ajuste de demonstração para revisar o desconto do Pix.");
    await page.getByRole("tab", { name: "Cupons" }).click();
    await page.getByLabel("Código").first().fill("GARIMPO12");
    await page.getByRole("button", { name: "Revisar alterações" }).click();
    const confirmacao = page.getByRole("dialog");
    await expect(confirmacao).toContainText("10%");
    await expect(confirmacao).toContainText("12%");
    await expect(confirmacao).toContainText("GARIMPO10");
    await expect(confirmacao).toContainText("GARIMPO12");
    await page.getByRole("button", { name: "Confirmar mudanças" }).click();
    await expect(page.getByRole("status")).toContainText("Nenhuma regra foi enviada à API real");
  });

  test("passa axe e não cria overflow nas três larguras", async ({ page }) => {
    test.setTimeout(120_000);
    await entrarEquipe(page);
    const rotas = [
      "/admin",
      "/admin/anuncios/an-501",
      "/admin/denuncias",
      "/admin/denuncias/dn-301",
      "/admin/disputas",
      "/admin/disputas/dp-901",
      "/admin/regras",
    ];
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const rota of rotas) {
        await page.goto(rota);
        await page.waitForLoadState("networkidle");
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(overflow, `overflow horizontal em ${width}px em ${rota}`).toBe(false);
        const { violations } = await new AxeBuilder({ page }).withTags(tagsAxe).analyze();
        expect(violations.map((violacao) => `${violacao.id}: ${violacao.nodes[0]?.target.join(" ")}`), `axe em ${width}px em ${rota}`).toEqual([]);
      }
    }
  });
});
