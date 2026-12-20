import { expect, test, type Page } from "@playwright/test";
import type { Pedido } from "@/lib/api/checkout/contrato";
import { podeAbrirDisputa, validarAnexoDisputa } from "@/lib/pedido";
import { preencherEntrega } from "./ajudantes";

function pedidoFixture(acompanhamento: NonNullable<Pedido["acompanhamento"]>): Pedido {
  return {
    id: "pedido-fixture",
    criadoEm: "2026-12-18T12:00:00.000Z",
    demonstracao: true,
    pagamento: "pix",
    statusPagamento: "pago",
    itens: [{ slug: "samsung-980-500gb-0062", nome: "Samsung 980 500GB", valor: 17790, vendedorId: "vendedor-1", vendedorNome: "Vendedor 1" }],
    grupos: [{
      id: "vendedor-1",
      vendedorId: "vendedor-1",
      vendedorNome: "Vendedor 1",
      itens: [{ slug: "samsung-980-500gb-0062", nome: "Samsung 980 500GB", valor: 17790, vendedorId: "vendedor-1", vendedorNome: "Vendedor 1" }],
      frete: 1500,
      prazoFrete: "2 a 4 dias úteis",
    }],
    totais: { subtotal: 17790, frete: 1500, desconto: 0, total: 19290 },
    email: "comprador@exemplo.com",
    nome: "Ana Teste",
    endereco: { cep: "01310100", rua: "Avenida Paulista", numero: "10", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" },
    acompanhamento,
  };
}

function acompanhamento(estado: string, overrides: Partial<NonNullable<Pedido["acompanhamento"]>> = {}): NonNullable<Pedido["acompanhamento"]> {
  return {
    estado,
    historico: [{ estado, ocorridoEm: "2026-12-19T12:00:00.000Z" }],
    prazoContestacaoAte: "2027-01-02T23:59:00.000Z",
    podeConfirmarRecebimento: estado === "entregue",
    podeAbrirDisputa: estado === "entregue",
    ...overrides,
  };
}

async function entrar(page: Page, email = "pedido-card-54@exemplo.com") {
  if (email === "pedido-card-54@exemplo.com") {
    const sufixo = test.info().title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 70);
    email = `pedido-${sufixo}@exemplo.com`;
  }
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page).toHaveURL(/\/conta\/pedidos$/);
}

async function servirPedido(page: Page, pedido: Pedido) {
  await page.route(`**/api/conta/pedidos/${pedido.id}`, (route) => route.fulfill({ json: pedido }));
  await page.goto(`/conta/pedidos/${pedido.id}`);
  await expect(page.getByRole("heading", { name: `Pedido #${pedido.id}` })).toBeVisible();
}

test("regra de disputa exige estado entregue e prazo futuro", () => {
  expect(podeAbrirDisputa({ acompanhamento: acompanhamento("entregue") }, Date.parse("2026-12-20T00:00:00Z"))).toBe(true);
  expect(podeAbrirDisputa({ acompanhamento: acompanhamento("entregue", { prazoContestacaoAte: "2026-12-19T00:00:00Z" }) }, Date.parse("2026-12-20T00:00:00Z"))).toBe(false);
  expect(podeAbrirDisputa({ acompanhamento: acompanhamento("enviado") }, Date.parse("2026-12-20T00:00:00Z"))).toBe(false);
  expect(podeAbrirDisputa({ acompanhamento: acompanhamento("estado_novo") }, Date.parse("2026-12-20T00:00:00Z"))).toBe(false);
  expect(validarAnexoDisputa({ name: "foto.png", type: "image/png", size: 4 })).toBeUndefined();
  expect(validarAnexoDisputa({ name: "arquivo.exe", type: "application/octet-stream", size: 4 })).toMatch(/JPEG, PNG ou WebP/);
  expect(validarAnexoDisputa({ name: "video.mp4", type: "video/mp4", size: 50 * 1024 * 1024 + 1 })).toMatch(/50 MB/);
});

test("timeline apresenta todos os estados conhecidos e deixa estado novo neutro", async ({ page }) => {
  await entrar(page);
  const conhecidos = ["aguardando_pagamento", "pago", "enviado", "entregue", "em_disputa", "concluido", "cancelado", "reembolsado"];
  const pedido = pedidoFixture(acompanhamento("estado_novo", {
    historico: conhecidos.map((estado, indice) => ({ estado, ocorridoEm: `2026-12-${String(indice + 1).padStart(2, "0")}T12:00:00.000Z`, motivo: indice === 2 ? "Objeto aceito pela transportadora." : undefined })),
  }));
  await servirPedido(page, pedido);
  for (const rotulo of ["Aguardando pagamento", "Pago", "Enviado", "Entregue", "Em disputa", "Concluído", "Cancelado", "Reembolsado"]) {
    await expect(page.getByText(rotulo, { exact: true }).first()).toBeVisible();
  }
  await expect(page.getByText("Atualização do pedido").first()).toBeVisible();
  await expect(page.getByText("Objeto aceito pela transportadora.")).toBeVisible();
});

test("detalhe mostra rastreio HTTPS, copia o código e bloqueia link inseguro", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => undefined } });
  });
  await entrar(page);
  const pedido = pedidoFixture(acompanhamento("enviado", {
    historico: [{ estado: "pago", ocorridoEm: "2026-12-18T12:00:00Z" }, { estado: "enviado", ocorridoEm: "2026-12-19T12:00:00Z" }],
    rastreio: { codigo: "BR123456789", transportadora: "Correios", url: "https://rastreamento.example/pedido" },
    prazoContestacaoAte: null,
  }));
  await servirPedido(page, pedido);
  const link = page.getByRole("link", { name: /Acompanhar na transportadora/ });
  await expect(link).toHaveAttribute("href", "https://rastreamento.example/pedido");
  await expect(link).toHaveAttribute("rel", /noopener/);
  await page.getByRole("button", { name: "Copiar código" }).click();
  await expect(page.getByRole("button", { name: "Código copiado" })).toBeVisible();

  const inseguro = pedidoFixture(acompanhamento("enviado", {
    rastreio: { codigo: "BR123456789", transportadora: "Correios", url: "javascript:alert(1)" },
    prazoContestacaoAte: null,
  }));
  await page.unroute(`**/api/conta/pedidos/${inseguro.id}`);
  await page.route(`**/api/conta/pedidos/${inseguro.id}`, (route) => route.fulfill({ json: inseguro }));
  await page.reload();
  await expect(page.getByText("O link de rastreio ainda não está disponível.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Acompanhar na transportadora/ })).toHaveCount(0);
});

test("confirma recebimento com diálogo de consequência e atualiza a timeline", async ({ page }) => {
  await entrar(page);
  let pedido = pedidoFixture(acompanhamento("entregue"));
  await page.route(`**/api/conta/pedidos/${pedido.id}`, (route) => route.fulfill({ json: pedido }));
  await page.route(`**/api/conta/pedidos/${pedido.id}/recebimento`, async (route) => {
    pedido = { ...pedido, acompanhamento: acompanhamento("concluido", { historico: [...pedido.acompanhamento!.historico, { estado: "concluido", ocorridoEm: "2026-12-20T12:00:00Z" }] }) };
    await route.fulfill({ json: { pedido } });
  });
  await page.goto(`/conta/pedidos/${pedido.id}`);
  await page.getByRole("button", { name: "Confirmar recebimento" }).click();
  await expect(page.getByRole("dialog")).toContainText("valor retido é liberado para o vendedor");
  await expect(page.getByRole("dialog")).toContainText("não pode ser desfeita");
  await expect(page.getByRole("dialog")).toContainText("Nenhum dinheiro será movimentado");
  await page.getByRole("dialog").getByRole("button", { name: "Confirmar recebimento" }).click();
  await expect(page.getByText("Concluído").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirmar recebimento" })).toHaveCount(0);
});

test("prazo vencido não oferece formulário de disputa", async ({ page }) => {
  await entrar(page);
  const pedido = pedidoFixture(acompanhamento("entregue", { prazoContestacaoAte: "2026-01-01T00:00:00.000Z" }));
  await servirPedido(page, pedido);
  await expect(page.getByRole("link", { name: "Abrir disputa" })).toHaveCount(0);
  await page.goto(`/conta/pedidos/${pedido.id}/disputa`);
  await expect(page.getByText(/não pode receber uma disputa agora/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviar fotos ou vídeo" })).toHaveCount(0);
});

test("disputa envia anexos, mostra progresso, remove arquivo e confirma abertura", async ({ page }) => {
  await entrar(page);
  let pedido = pedidoFixture(acompanhamento("entregue"));
  await page.route(`**/api/conta/pedidos/${pedido.id}`, (route) => route.fulfill({ json: pedido }));
  let removido = false;
  await page.route(`**/api/conta/pedidos/${pedido.id}/disputa/anexos`, async (route) => {
    if (route.request().method() === "DELETE") {
      removido = true;
      await route.fulfill({ status: 204, body: "" });
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
    await route.fulfill({ json: { anexo: { id: "anexo-1", nome: "evidencia.png", tipo: "image/png", tamanho: 4 } } });
  });
  await page.route(`**/api/conta/pedidos/${pedido.id}/disputa`, async (route) => {
    const body = route.request().postDataJSON() as { motivo: string; descricao: string; anexos: string[] };
    expect(body).toMatchObject({ motivo: "produto_com_defeito", descricao: "A peça não liga desde que chegou.", anexos: ["anexo-1"] });
    pedido = { ...pedido, acompanhamento: acompanhamento("em_disputa") };
    await route.fulfill({ json: { pedido } });
  });
  await page.goto(`/conta/pedidos/${pedido.id}/disputa`);
  await expect(page.getByText("O acompanhamento do caso será feito por e-mail.")).toBeVisible();
  await expect(page.getByText("Qualquer custo da disputa será descontado do valor retido do pedido.")).toBeVisible();
  await page.getByRole("radio", { name: "Produto com defeito" }).check();
  await page.getByLabel("Descrição da disputa").fill("A peça não liga desde que chegou.");
  await page.getByLabel("Escolher fotos ou vídeos para anexar").setInputFiles({ name: "evidencia.png", mimeType: "image/png", buffer: Buffer.from([1, 2, 3, 4]) });
  await expect(page.getByRole("progressbar")).toBeVisible();
  await expect(page.getByText("evidencia.png").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Tentar enviar novamente" })).toHaveCount(0);
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await page.getByRole("button", { name: "Remover evidencia.png" }).click();
  await expect.poll(() => removido).toBe(true);
  await page.getByLabel("Escolher fotos ou vídeos para anexar").setInputFiles({ name: "evidencia.png", mimeType: "image/png", buffer: Buffer.from([1, 2, 3, 4]) });
  await expect(page.getByText("evidencia.png").first()).toBeVisible();
  await page.getByRole("button", { name: "Abrir disputa" }).click();
  await expect(page).toHaveURL(new RegExp(`/conta/pedidos/${pedido.id}$`));
  await expect(page.getByText("Em disputa").first()).toBeVisible();
});

test("upload rejeita mais de cinco arquivos antes de enviar", async ({ page }) => {
  await entrar(page);
  const pedido = pedidoFixture(acompanhamento("entregue"));
  await page.route(`**/api/conta/pedidos/${pedido.id}`, (route) => route.fulfill({ json: pedido }));
  let enviados = 0;
  await page.route(`**/api/conta/pedidos/${pedido.id}/disputa/anexos`, async (route) => {
    enviados += 1;
    await route.fulfill({ json: { anexo: { id: `anexo-${enviados}`, nome: "foto.png", tipo: "image/png", tamanho: 4 } } });
  });
  await page.goto(`/conta/pedidos/${pedido.id}/disputa`);
  const fotos = Array.from({ length: 6 }, (_, indice) => ({ name: `foto-${indice}.png`, mimeType: "image/png", buffer: Buffer.from([1]) }));
  await page.getByLabel("Escolher fotos ou vídeos para anexar").setInputFiles(fotos);
  await expect(page.getByText("A disputa aceita até 5 arquivos.", { exact: true })).toBeVisible();
  expect(enviados).toBe(0);
});

test("upload interrompido informa o problema e permite tentar novamente", async ({ page }) => {
  await entrar(page);
  const pedido = pedidoFixture(acompanhamento("entregue"));
  await page.route(`**/api/conta/pedidos/${pedido.id}`, (route) => route.fulfill({ json: pedido }));
  let tentativas = 0;
  await page.route(`**/api/conta/pedidos/${pedido.id}/disputa/anexos`, async (route) => {
    tentativas += 1;
    if (tentativas === 1) {
      await route.abort("failed");
      return;
    }
    await route.fulfill({ json: { anexo: { id: "anexo-reenviado", nome: "foto.png", tipo: "image/png", tamanho: 4 } } });
  });
  await page.goto(`/conta/pedidos/${pedido.id}/disputa`);
  await page.getByLabel("Escolher fotos ou vídeos para anexar").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: Buffer.from([1, 2, 3, 4]) });
  await expect(page.getByText("O envio foi interrompido. Tente enviar o arquivo novamente.")).toBeVisible();
  await page.getByRole("button", { name: "Tentar enviar novamente" }).click();
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await expect.poll(() => tentativas).toBe(2);
  await expect(page.getByText("foto.png").first()).toBeVisible();
});

test("API mascara pedido de outra conta como não encontrado", async ({ page }) => {
  const emailA = "pedido-dono-card54@exemplo.com";
  await entrar(page, emailA);
  await page.goto("/p/samsung-980-500gb-0062");
  await page.getByRole("button", { name: "Comprar agora" }).click();
  await preencherEntrega(page);
  let pedidoId = "";
  page.on("response", async (resposta) => {
    if (resposta.url().endsWith("/api/pedidos") && resposta.request().method() === "POST") {
      const dados = await resposta.json() as { pedido?: { id?: string } };
      pedidoId = dados.pedido?.id ?? "";
    }
  });
  await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
  await expect(page).toHaveURL(/\/pedido\/.+\/obrigado$/);
  await expect.poll(() => pedidoId).not.toBe("");

  await page.evaluate(async () => { await fetch("/api/sessao", { method: "DELETE" }); });
  await entrar(page, "pedido-outra-conta-card54@exemplo.com");
  const resposta = await page.evaluate(async (id) => {
    const retorno = await fetch(`/api/conta/pedidos/${encodeURIComponent(id)}`, { cache: "no-store" });
    return { status: retorno.status, corpo: await retorno.json() };
  }, pedidoId);
  expect(resposta.status).toBe(404);
  expect(resposta.corpo).toMatchObject({ codigo: "pedido-nao-encontrado" });
});
