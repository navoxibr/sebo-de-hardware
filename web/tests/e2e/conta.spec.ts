import { expect, test, type Page } from "@playwright/test";
import { ErroContaMock, reenviarCodigoMock, solicitarCodigoMock, verificarBloqueioExclusaoMock, verificarCodigoMock } from "@/lib/api/conta/mock";
import { PECA_DISPONIVEL, preencherEntrega, simularViaCep, visivel } from "./ajudantes";

function emailDaExecucao(sufixo = "") {
  const titulo = test.info().title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `teste-${titulo}${sufixo}@exemplo.com`;
}

async function entrar(page: Page, email = emailDaExecucao()) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Enviar código" }).click();
  await expect(page.getByText(`Enviamos um código para ${email}.`)).toBeVisible();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page).toHaveURL(/\/conta\/pedidos$/);
  return email;
}

async function enviarCodigo(page: Page, email: string) {
  return page.evaluate(async (valor) => {
    const resposta = await fetch("/api/sessao/codigo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: valor }),
    });
    return { status: resposta.status, corpo: await resposta.json() };
  }, email);
}

test.beforeEach(async ({ page }) => {
  await simularViaCep(page);
});

test("guarda no servidor mantém o destino da página e sessão httpOnly", async ({ page }) => {
  await page.goto("/conta/salvos");
  await expect(page).toHaveURL(/\/entrar\?volta=%2Fconta%2Fsalvos/);
  await page.getByLabel("E-mail").fill(emailDaExecucao());
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page).toHaveURL(/\/conta\/salvos$/);
  const cookie = (await page.context().cookies()).find((item) => item.name === "sebo_sessao");
  expect(cookie).toBeDefined();
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.secure).toBe(true);
  expect(cookie?.sameSite).toBe("Lax");
  expect(page.url()).not.toContain("@exemplo.com");
});

test("login valida e-mail e mostra erro para código incorreto", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill("errado");
  await page.getByRole("button", { name: "Enviar código" }).click();
  await expect(page.getByText(/e-mail válido/)).toBeVisible();

  await page.getByLabel("E-mail").fill(emailDaExecucao());
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("111111");
  await expect(page.getByText(/Código incorreto/)).toBeVisible();
  await expect(page.getByLabel("Código de 6 números")).toBeFocused();
  await expect(page.getByRole("button", { name: /Reenviar em/ })).toBeDisabled();
});

test("código vencido explica como recuperar o acesso e reenvia", async ({ page }) => {
  await page.route("**/api/sessao/codigo", async (route) => {
    await route.fulfill({ json: { challengeId: "desafio-ui", expiresInSeconds: 600, resendAfterSeconds: 0 } });
  });
  await page.route("**/api/sessao/verificar", async (route) => {
    await route.fulfill({ status: 410, json: { erro: "Esse código venceu. Peça um novo para continuar.", codigo: "codigo-vencido" } });
  });
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(emailDaExecucao());
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page.getByText(/código venceu/)).toBeVisible();
  await page.getByRole("button", { name: "Reenviar código" }).click();
  await expect(page.getByText(/Enviamos outro código/)).toBeVisible();
});

test("destino externo é ignorado com fallback interno", async ({ page }) => {
  await page.goto("/entrar?volta=//malicioso.com");
  await page.getByLabel("E-mail").fill(emailDaExecucao());
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page).toHaveURL(/\/conta\/pedidos$/);
  expect(page.url()).not.toContain("malicioso.com");
});

test("mock expira códigos, permite reenvio e limita as tentativas", () => {
  const email = emailDaExecucao();
  const agora = 2_000_000;
  const desafio = solicitarCodigoMock(email, agora);
  expect(() => verificarCodigoMock(email, desafio.challengeId, "123456", agora + 10 * 60 * 1000)).toThrow(ErroContaMock);

  const reenvio = reenviarCodigoMock(email, desafio.challengeId, agora + 60_000);
  expect(reenvio.challengeId).toBe(desafio.challengeId);
  expect(reenvio.expiresInSeconds).toBe(600);
  for (let tentativa = 0; tentativa < 5; tentativa += 1) {
    try {
      verificarCodigoMock(email, desafio.challengeId, "000000", agora + 60_001 + tentativa);
    } catch (erro) {
      expect(erro).toBeInstanceOf(ErroContaMock);
    }
  }
  expect(() => verificarCodigoMock(email, desafio.challengeId, "123456", agora + 60_010)).toThrow(/limite de tentativas/);
  expect(() => verificarBloqueioExclusaoMock(0, 1)).toThrow(/pedido ou disputa em aberto/);
});

test("API limita solicitações de código por e-mail", async ({ page }) => {
  await page.goto("/");
  const email = emailDaExecucao();
  const respostas = [];
  for (let tentativa = 0; tentativa < 6; tentativa += 1) respostas.push(await enviarCodigo(page, email));
  expect(respostas.slice(0, 5).every((resposta) => resposta.status === 200)).toBe(true);
  expect(respostas[5].status).toBe(429);
  expect(respostas[5].corpo.codigo).toBe("limite-envio");
  expect(respostas[5].corpo.retryAfterSeconds).toBeGreaterThan(0);
});

test("migra dados legados uma vez e remove PII do localStorage", async ({ page }) => {
  const email = emailDaExecucao();
  await page.addInitScript((emailInicial) => {
    if (sessionStorage.getItem("__legacy_account_seeded")) return;
    sessionStorage.setItem("__legacy_account_seeded", "1");
    window.localStorage.setItem("sh-loja", JSON.stringify({
      state: {
        itens: ["samsung-980-500gb-0062"],
        usuario: { email: emailInicial, nome: "Ana Legada" },
        enderecos: [{ id: "casa-antiga", apelido: "Casa", cep: "01310-100", rua: "Avenida Paulista", numero: "10", complemento: "", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" }],
        salvos: ["samsung-980-500gb-0062"],
        alertas: { "samsung-980-500gb-0062": emailInicial },
        pedidos: [{ contato: { email: emailInicial }, endereco: "Avenida Paulista, 10" }],
      },
      version: 0,
    }));
  }, email);
  await page.goto("/entrar");

  await entrar(page, email);
  await page.goto("/conta/dados");
  await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Ana Legada");
  await page.goto("/conta/enderecos");
  await expect(page.getByText("Casa", { exact: true })).toBeVisible();
  await page.goto("/conta/salvos");
  await expect(visivel(page, "article")).toHaveCount(1);
  await page.goto("/conta/alertas");
  await expect(page.getByText(`Aviso para ${email}`)).toBeVisible();

  const estado = await page.evaluate(() => JSON.parse(localStorage.getItem("sh-loja") ?? "{}").state);
  expect(estado.itens).toBeUndefined();
  expect(estado.contaMigrada).toBe(true);
  expect(estado).not.toHaveProperty("usuario");
  expect(estado).not.toHaveProperty("enderecos");
  expect(estado).not.toHaveProperty("salvos");
  expect(estado).not.toHaveProperty("alertas");
  expect(estado).not.toHaveProperty("pedidos");
  expect((await page.context().cookies()).some((item) => item.name === "sebo_carrinho" && item.httpOnly)).toBe(true);

  await page.reload();
  await expect(page).toHaveURL(/\/conta\/alertas$/);
  await expect(page.getByText(`Aviso para ${email}`)).toBeVisible();
});

test("dados legados de outro e-mail não são transferidos", async ({ page }) => {
  const emailLegado = emailDaExecucao("-legado");
  const emailNovo = emailDaExecucao("-novo");
  await page.addInitScript((valor) => localStorage.setItem("sh-loja", JSON.stringify({
    state: { usuario: { email: valor, nome: "Pessoa anterior" }, enderecos: [], salvos: [], alertas: {}, itens: [] },
    version: 0,
  })), emailLegado);
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(emailNovo);
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page.getByText(/pertencem a outro e-mail/)).toBeVisible();
  expect((await page.context().cookies()).some((item) => item.name === "sebo_sessao")).toBe(false);
});

test("pedido aparece na conta com o detalhe", async ({ page }) => {
  await entrar(page);
  await page.goto(PECA_DISPONIVEL);
  await page.getByRole("button", { name: "Comprar agora" }).click();
  await preencherEntrega(page);
  await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
  await expect(page).toHaveURL(/obrigado$/);
  await page.goto("/conta/pedidos");
  await visivel(page, "main a[href*='/conta/pedidos/']").first().click();
  await expect(visivel(page, "span").filter({ hasText: "Aguardando pagamento" }).first()).toBeVisible();
  await expect(visivel(page, "a").filter({ hasText: "Samsung 980 500GB" })).toBeVisible();
});

test("salvos e endereços atualizam pela API", async ({ page }) => {
  await entrar(page);
  await page.goto(PECA_DISPONIVEL);
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.goto("/conta/salvos");
  await expect(visivel(page, "article")).toHaveCount(1);
  await page.getByRole("button", { name: /Tirar/ }).click();
  await expect(page.getByRole("heading", { name: "Nenhuma peça salva." })).toBeVisible();

  await page.goto("/conta/enderecos");
  await page.getByRole("button", { name: "Novo endereço" }).click();
  await page.getByRole("button", { name: "Salvar endereço" }).click();
  await expect(page.getByRole("dialog").locator("[data-slot=field-error]").first()).toBeVisible();
  await page.getByLabel("Nome do endereço").fill("Casa");
  await page.getByLabel("CEP").fill("01310100");
  await expect(page.getByLabel("Endereço", { exact: true })).toHaveValue("Avenida Paulista");
  await page.getByLabel("Número").fill("10");
  await page.getByRole("button", { name: "Salvar endereço" }).click();
  await expect(visivel(page, "main li").filter({ hasText: "Casa" })).toHaveCount(1);
  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByLabel("Nome do endereço").fill("Trabalho");
  await page.getByRole("button", { name: "Salvar endereço" }).click();
  await expect(visivel(page, "main li").filter({ hasText: "Trabalho" })).toHaveCount(1);
  await page.getByRole("button", { name: "Remover" }).click();
  await expect(page.getByText(/Nenhum endereço salvo/)).toBeVisible();
});

test("avise-me funciona sem login e não guarda e-mail localmente", async ({ page }) => {
  await page.goto("/p/fortrek-ps-500w-0079");
  await page.getByRole("button", { name: /Avise-me/ }).click();
  await page.getByLabel("E-mail").fill(emailDaExecucao());
  await page.getByRole("button", { name: "Criar aviso" }).click();
  await expect(page.getByText(/Vamos avisar em/)).toBeVisible();
  const estado = await page.evaluate(() => JSON.parse(localStorage.getItem("sh-loja") ?? "{\"state\":{}}").state);
  expect(JSON.stringify(estado)).not.toContain("@exemplo.com");
});

test("exclusão informa o motivo quando há pedido em aberto", async ({ page }) => {
  await entrar(page, "pedido-aberto@exemplo.com");
  await page.goto("/conta/privacidade");
  await page.getByRole("button", { name: "Excluir conta" }).click();
  await page.getByRole("button", { name: "Sim, excluir conta" }).click();
  await expect(page.getByRole("alert")).toHaveText(/pedido ou disputa em aberto/);
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("sair encerra a sessão e a guarda volta a pedir login", async ({ page }) => {
  await entrar(page);
  await page.goto("/conta/dados");
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL("/");
  expect((await page.context().cookies()).some((cookie) => cookie.name === "sebo_sessao")).toBe(false);
  await page.goto("/conta/dados");
  await expect(page).toHaveURL(/\/entrar\?volta=%2Fconta%2Fdados/);
});

test("privacidade exporta e exclui pela API sem apagar o carrinho", async ({ page }) => {
  await entrar(page);
  await page.goto(PECA_DISPONIVEL);
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await expect(page.getByRole("dialog").getByText("Seu carrinho")).toBeVisible();
  await page.goto("/conta/privacidade");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Baixar arquivo" }).click()]);
  expect(download.suggestedFilename()).toBe("meus-dados-sebo-de-hardware.json");
  await page.getByRole("button", { name: "Excluir conta" }).click();
  await page.getByRole("button", { name: "Sim, excluir conta" }).click();
  await expect(page).toHaveURL("/");
  const estado = await page.evaluate(() => JSON.parse(localStorage.getItem("sh-loja") ?? "{}").state);
  expect(estado.usuario).toBeUndefined();
  expect(estado.pedidos).toBeUndefined();
  expect(estado.itens).toBeUndefined();
  expect((await page.context().cookies()).some((item) => item.name === "sebo_sessao")).toBe(false);
  expect((await page.context().cookies()).some((item) => item.name === "sebo_carrinho" && item.httpOnly)).toBe(true);
});
