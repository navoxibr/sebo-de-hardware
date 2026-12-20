import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const emailEquipeTeste = "equipe@teste.local";
const senhaEquipeTeste = "credencial-de-equipe-e2e";
const tagsAxe = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

async function entrarEquipe(page: Page) {
  await entrarComo(page, emailEquipeTeste, senhaEquipeTeste);
}

async function entrarComo(page: Page, email: string, senha: string) {
  await page.goto("/admin/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin(?:\/tickets)?$/);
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

  test("mostra sinais como indícios e abre a revisão do anúncio", async ({ page }) => {
    await entrarEquipe(page);
    await page.goto("/admin/riscos?tipo=serial_repetido");
    await expect(page.getByRole("heading", { name: "Sinais para revisar" })).toBeVisible();
    await expect(page.getByRole("table").getByText("O número de série informado também aparece em outro anúncio ativo.")).toBeVisible();
    await expect(page.getByText("Um sinal pede conferência; não confirma fraude.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Processador Ryzen 5 5600" })).toHaveCount(0);

    await page.getByRole("link", { name: "Revisar", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/anuncios\/an-501$/);
    await expect(page.getByRole("heading", { name: "Sinais para conferir" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Revisar decisão" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Decisão" })).toContainText("Aprovar anúncio");
    await expect(page.getByRole("combobox", { name: "Decisão" })).toContainText("Reprovar anúncio");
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
    await page.goto("/admin/tickets?q=Modelo+da+placa&ticket=tk-7001");
    await expect(page.getByRole("heading", { name: "Histórico do chamado" })).toBeVisible();
    await expect(page.getByText("Encaminhei por e-mail uma foto da etiqueta.")).toBeVisible();
    await page.getByLabel("Resolução", { exact: true }).selectOption("reembolso_parcial");
    await page.getByLabel("Valor do reembolso (R$)").fill("500.00");
    await page.getByLabel("Motivo da resolução").fill("O anúncio omitiu diferença confirmada pelas evidências anexadas.");
    await page.getByRole("button", { name: "Revisar resolução" }).click();
    await expect(page.getByRole("dialog")).toContainText("R$ 500,00");
    await page.getByRole("button", { name: "Confirmar resolução" }).click();
    await expect(page.getByRole("heading", { name: "Resolução da disputa" })).toBeVisible();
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

  test("edita configurações operacionais, rejeita limite inválido e registra autor e data", async ({ page }) => {
    await entrarEquipe(page);
    await page.goto("/admin/configuracoes");
    await expect(page.getByRole("heading", { name: "Configurações de negócio" })).toBeVisible();
    await expect(page.getByLabel("Publicação paga de destaques")).not.toBeChecked();
    await expect(page.getByLabel("Publicação paga de destaques")).toBeDisabled();
    await expect(page.getByLabel("Prazo da reserva")).toHaveValue("");

    await page.getByLabel("Prazo da reserva").fill("30");
    await page.getByLabel("Motivo da alteração").fill("Valor de demonstração para conferir o histórico operacional.");
    await page.getByRole("button", { name: "Revisar configurações" }).click();
    await expect(page.getByRole("dialog")).toContainText("Sem configuração");
    await expect(page.getByRole("dialog")).toContainText("30 min");
    await page.getByRole("button", { name: "Confirmar mudanças" }).click();
    await expect(page.getByRole("status")).toContainText("Nenhuma regra foi enviada à API real");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(page.getByRole("table").getByText("Prazo da reserva")).toBeVisible();
    await expect(page.getByRole("row", { name: /Prazo da reserva/ }).getByText("Equipe E2E")).toBeVisible();

    const resposta = await page.evaluate(async () => {
      const atual = await fetch("/api/equipe/configuracoes").then((item) => item.json()) as { versao: number; configuracoesNegocio: Record<string, number | null> };
      const invalida = await fetch("/api/equipe/configuracoes", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          versaoEsperada: atual.versao,
          configuracoesNegocio: { ...atual.configuracoesNegocio, reservaMinutos: 10_081 },
          motivo: "Tentativa de ultrapassar o limite de reserva do painel.",
        }),
      });
      return invalida.status;
    });
    expect(resposta).toBe(400);
  });

  test("mostra métricas sem dados para o período e não calcula comparação", async ({ page }) => {
    await entrarEquipe(page);
    await page.goto("/admin/metricas?periodo=7d");
    await expect(page.getByRole("heading", { name: "Métricas do Sebo" })).toBeVisible();
    await expect(page.getByLabel("Período")).toHaveValue("7d");
    await expect(page.getByRole("rowheader", { name: "Pedidos concluídos" })).toBeVisible();
    await expect(page.getByRole("rowheader", { name: "Conversão" })).toBeVisible();
    await expect(page.getByRole("rowheader", { name: "Tempo até a venda" })).toBeVisible();
    await expect(page.getByRole("rowheader", { name: "Taxa de disputa" })).toBeVisible();
    await expect(page.getByRole("rowheader", { name: "Margem por pedido" })).toBeVisible();
    await expect(page.getByRole("table").getByText("Sem dados")).toHaveCount(5);
    await expect(page.getByText("Comparação com período anterior indisponível")).toBeVisible();
  });

  test("mantém publicação paga desativada e explica os estados de destaque", async ({ page }) => {
    await entrarEquipe(page);
    await page.goto("/admin/destaques");
    await expect(page.getByRole("heading", { name: "Destaques e espaços" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Criar destaque" })).toBeDisabled();
    await expect(page.getByRole("table").getByText("Agendado")).toBeVisible();
    await expect(page.getByRole("table").getByText("Ativo")).toBeVisible();
    await expect(page.getByRole("table").getByText("Encerrado")).toBeVisible();
    await expect(page.getByText("Nenhuma campanha cadastrada")).toBeVisible();
  });

  test("passa axe e não cria overflow nas três larguras", async ({ page }) => {
    test.setTimeout(120_000);
    await entrarEquipe(page);
    const rotas = [
      "/admin",
      "/admin/riscos",
      "/admin/tickets",
      "/admin/anuncios/an-501",
      "/admin/denuncias",
      "/admin/denuncias/dn-301",
      "/admin/disputas",
      "/admin/disputas/dp-901",
      "/admin/regras",
      "/admin/configuracoes",
      "/admin/metricas",
      "/admin/destaques",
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

  test("aplica a matriz de moderador, suporte e Admin nas telas e nas rotas", async ({ page }) => {
    await entrarComo(page, "moderador@teste.local", "credencial-moderador-e2e");
    await expect(page.getByRole("link", { name: "Riscos" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Denúncias" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Chamados" })).toHaveCount(0);
    await page.goto("/admin/tickets");
    await expect(page).toHaveURL(/\/admin\/sem-permissao$/);
    await expect(page.getByRole("heading", { name: "Acesso não disponível" })).toBeVisible();
    const moderadorSemAcao = await page.evaluate(async () => {
      const resposta = await fetch("/api/equipe/disputas/dp-902/decisao", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ resultado: "reembolso_integral", motivo: "Conferência de permissão do perfil moderador." }),
      });
      return resposta.status;
    });
    expect(moderadorSemAcao).toBe(403);

    await entrarComo(page, "suporte@teste.local", "credencial-suporte-e2e");
    await expect(page).toHaveURL(/\/admin\/tickets$/);
    await expect(page.getByRole("heading", { name: "Chamados de suporte" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Chamados" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Disputas" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Riscos" })).toHaveCount(0);
    await page.goto("/admin/riscos");
    await expect(page).toHaveURL(/\/admin\/sem-permissao$/);
    await page.goto("/admin/configuracoes");
    await expect(page).toHaveURL(/\/admin\/sem-permissao$/);
    await page.goto("/admin/metricas");
    await expect(page).toHaveURL(/\/admin\/sem-permissao$/);
    await page.goto("/admin/destaques");
    await expect(page).toHaveURL(/\/admin\/sem-permissao$/);
    const suporteSemAcao = await page.evaluate(async () => {
      const resposta = await fetch("/api/equipe/disputas/dp-902/decisao", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ resultado: "reembolso_integral", motivo: "Conferência de permissão do perfil suporte." }),
      });
      return resposta.status;
    });
    expect(suporteSemAcao).toBe(403);

    await page.goto("/admin/tickets?q=Dúvida+sobre+nota+fiscal&ticket=tk-7003");
    await expect(page.getByRole("heading", { name: "Dúvida sobre nota fiscal" })).toBeVisible();
    await page.getByLabel("Estado").last().selectOption("em_atendimento");
    await page.getByLabel("Responsável").last().selectOption("Equipe Suporte");
    await page.getByRole("button", { name: "Salvar chamado" }).click();
    await expect(page.getByRole("status")).toHaveText("Chamado atualizado.");
    await expect(page.getByText("Alterações do chamado")).toBeVisible();

    await entrarEquipe(page);
    await expect(page.getByRole("link", { name: "Riscos" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Chamados" })).toBeVisible();
    const fila = await page.evaluate(async () => {
      const resposta = await fetch("/api/equipe/tickets");
      const corpo = await resposta.json() as { total: number; itens: unknown[] };
      return { status: resposta.status, total: corpo.total, itens: corpo.itens.length };
    });
    expect(fila.status).toBe(200);
    expect(fila.total).toBeGreaterThan(70);
    expect(fila.itens).toBeLessThanOrEqual(6);
  });

  test("troca o chamado selecionado sem navegação completa nem perda da posição", async ({ page }) => {
    await entrarComo(page, "suporte@teste.local", "credencial-suporte-e2e");
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/admin/tickets");
    let itens = page.locator("aside[aria-label='Fila de tickets'] ol a");
    await expect(itens).toHaveCount(6);
    await itens.nth(3).click();
    await expect(page).toHaveURL(/ticket=tk-/);
    itens = page.locator("aside[aria-label='Fila de tickets'] ol a");
    await expect(page.locator("article[aria-labelledby='titulo-ticket-selecionado']")).toBeVisible();
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
    });
    const posicaoAlvo = await itens.nth(1).evaluate((elemento) => {
      const topo = Math.round(window.scrollY + elemento.getBoundingClientRect().top - 40);
      window.scrollTo({ top: topo, behavior: "instant" });
      return topo;
    });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(posicaoAlvo);
    const antes = await page.evaluate(() => ({ navegacoes: performance.getEntriesByType("navigation").length, scroll: window.scrollY }));
    await itens.nth(1).click();
    await expect(page).toHaveURL(/ticket=tk-/);
    const depois = await page.evaluate(() => ({ navegacoes: performance.getEntriesByType("navigation").length, scroll: window.scrollY }));
    expect(depois.navegacoes).toBe(antes.navegacoes);
    expect(depois.scroll).toBe(antes.scroll);
  });
});
