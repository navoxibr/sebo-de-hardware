import { expect, test, type Page } from "@playwright/test";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/9ioAAAAASUVORK5CYII=", "base64");

function emailDaExecucao() {
  const slug = test.info().title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `anuncio-${slug}@exemplo.com`;
}

async function continuar(page: Page, etapa: number) {
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText(`Etapa ${etapa + 1} de 7`)).toBeVisible();
}

async function preencherAteEtapa7(page: Page) {
  await page.goto("/vender/anunciar");
  const categoria = page.getByRole("combobox", { name: "Categoria" });
  await categoria.fill("Placas de vídeo");
  await page.getByRole("option", { name: "Placas de vídeo" }).click();
  await page.getByLabel("Marca").fill("NVIDIA");
  await expect(page.getByText("Informe a marca.")).toBeHidden();
  await page.getByRole("textbox", { name: "Modelo", exact: true }).fill("GeForce RTX 3060 Dual");
  await expect(page.getByText("Informe o modelo.")).toBeHidden();
  await continuar(page, 1);

  await page.getByRole("radio", { name: /Muito bom/ }).click();
  await continuar(page, 2);

  await page.getByLabel("Memória").fill("12 GB GDDR6");
  await page.getByLabel("Consumo").fill("170 W");
  await page.getByLabel("Slot").fill("PCIe 4.0 x16");
  await continuar(page, 3);

  await page.getByLabel("O que você testou?").fill("Inicialização e saída de vídeo");
  await page.getByRole("radio", { name: /Aprovado/ }).click();
  await page.getByLabel("Detalhe").fill("Iniciou e exibiu imagem por HDMI.");
  await continuar(page, 4);

  await page.getByLabel("Fotos da peça").setInputFiles({ name: "placa.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("Foto verificada e guardada no rascunho local.")).toBeVisible();
  await continuar(page, 5);

  await page.getByLabel("Preço que você pede").fill("500");
  await page.getByLabel("Preço de uma peça nova equivalente").fill("1200");
  await continuar(page, 6);
}

async function entrar(page: Page) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(emailDaExecucao());
  await page.getByRole("button", { name: "Enviar código" }).click();
  await page.getByLabel("Código de 6 números").fill("123456");
  await expect(page).toHaveURL(/\/conta\/pedidos$/);
}

async function ativarPublicacao(page: Page) {
  await page.route("**/api/anuncios/config", async (route) => {
    const response = await route.fetch();
    const config = await response.json() as Record<string, unknown>;
    await route.fulfill({ response, json: { ...config, publicacaoAtiva: true } });
  });
}

test("mantém a publicação desligada por padrão", async ({ page }) => {
  await page.goto("/vender/anunciar?etapa=7");
  await expect(page.getByRole("button", { name: "Publicar anúncio" })).toBeDisabled();
  await expect(page.getByRole("status").filter({ hasText: "A publicação está desligada por configuração" })).toBeVisible();
});

test("não cobre o fluxo de venda com a busca flutuante no mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/vender");
  await expect(page.getByRole("complementary", { name: "Atalho de busca" })).toHaveCount(0);
  await page.goto("/vender/anunciar");
  await expect(page.getByRole("complementary", { name: "Atalho de busca" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Continuar" })).toBeInViewport();
});

test("valida uma etapa por vez, retém os dados e mantém a etapa na URL", async ({ page }) => {
  await ativarPublicacao(page);
  await page.goto("/vender/anunciar");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Escolha uma categoria.")).toBeVisible();
  await expect(page.getByText("Informe a marca.")).toBeVisible();

  const categoria = page.getByRole("combobox", { name: "Categoria" });
  await categoria.fill("Placas de vídeo");
  await page.getByRole("option", { name: "Placas de vídeo" }).click();
  await page.getByLabel("Marca").fill("NVIDIA");
  await expect(page.getByText("Informe a marca.")).toBeHidden();
  await page.getByRole("textbox", { name: "Modelo", exact: true }).fill("GeForce RTX 3060 Dual");
  await expect(page.getByText("Informe o modelo.")).toBeHidden();
  await continuar(page, 1);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Escolha uma das quatro condições.")).toBeVisible();
  await page.getByRole("radio", { name: /Muito bom/ }).click();
  await continuar(page, 2);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Preencha memória.")).toBeVisible();
  await page.getByLabel("Memória").fill("12 GB GDDR6");
  await page.getByLabel("Consumo").fill("170 W");
  await page.getByLabel("Slot").fill("PCIe 4.0 x16");
  await continuar(page, 3);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Declare pelo menos um teste ou uma inspeção.")).toBeVisible();
  await page.getByLabel("O que você testou?").fill("Inicialização e saída de vídeo");
  await page.getByRole("radio", { name: /Aprovado/ }).click();
  await continuar(page, 4);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Adicione ao menos uma foto da peça.")).toBeVisible();
  await page.getByLabel("Fotos da peça").setInputFiles({ name: "placa.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("Foto verificada e guardada no rascunho local.")).toBeVisible();
  await continuar(page, 5);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Informe um preço maior que zero.")).toBeVisible();
  await page.getByLabel("Preço que você pede").fill("500");
  await page.getByLabel("Preço de uma peça nova equivalente").fill("1200");
  await continuar(page, 6);
  await page.getByRole("button", { name: "Publicar anúncio" }).click();
  await expect(page.getByText("Informe o peso em kg.")).toBeVisible();
  await expect(page).toHaveURL(/etapa=7$/);
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.reload();
  await expect(page).toHaveURL(/etapa=7$/);
  await expect(page.getByRole("heading", { name: "Envio e prévia" })).toBeVisible();
  for (let etapa = 7; etapa > 1; etapa--) {
    await page.getByRole("button", { name: "Voltar etapa" }).click();
  }
  await expect(page.getByText("Etapa 1 de 7")).toBeVisible();
  await expect(page.getByLabel("Marca")).toHaveValue("NVIDIA");
  await expect(page.getByRole("textbox", { name: "Modelo", exact: true })).toHaveValue("GeForce RTX 3060 Dual");
});

test("fotos têm texto alternativo, ordem por botões, progresso e remoção com desfazer", async ({ page }) => {
  await page.goto("/vender/anunciar?etapa=5");
  await page.getByLabel("Fotos da peça").setInputFiles([
    { name: "frente.png", mimeType: "image/png", buffer: PNG },
    { name: "verso.png", mimeType: "image/png", buffer: PNG },
  ]);
  await expect(page.getByText("Foto verificada e guardada no rascunho local.")).toHaveCount(2);
  await page.getByRole("button", { name: "Mover foto 2 para cima" }).click();
  await expect(page.getByText(/Foto 1 · verso.png/)).toBeVisible();
  await page.getByLabel("Texto alternativo").nth(0).fill("Placa gráfica vista do verso com conectores");
  await page.getByRole("button", { name: "Remover foto 1" }).click();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByText(/Foto 1 · verso.png/)).toBeVisible();
  await expect(page.getByLabel("Texto alternativo").first()).toHaveValue("Placa gráfica vista do verso com conectores");
});

test("mantém fotos no rascunho local quando o serviço de envio não está disponível", async ({ page }) => {
  await page.route("**/api/anuncios/config", async (route) => {
    await route.fulfill({ json: { publicacaoAtiva: false, regrasDisponiveis: false, fotosApiDisponiveis: false, descontoPix: null, parcelas: null } });
  });
  let chamadasDeEnvio = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/anuncios/fotos")) chamadasDeEnvio++;
  });
  await page.goto("/vender/anunciar?etapa=5");
  await page.getByLabel("Fotos da peça").setInputFiles({ name: "rascunho-local.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("Foto verificada e guardada no rascunho local.")).toBeVisible();
  expect(chamadasDeEnvio).toBe(0);
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.reload();
  await expect(page.getByText(/Foto 1 · rascunho-local.png/)).toBeVisible();
  await expect(page.getByText("Foto verificada e guardada no rascunho local.")).toBeVisible();
});

test("mostra o card e a página de produto compartilhados na prévia", async ({ page }) => {
  await preencherAteEtapa7(page);
  await page.getByLabel("Peso").fill("1.4");
  await page.getByLabel("Largura").fill("27");
  await page.getByLabel("Altura").fill("12");
  await page.getByLabel("Profundidade").fill("5");
  await expect(page.getByRole("article").getByText("GeForce RTX 3060 Dual")).toBeVisible();
  await page.getByRole("button", { name: "Ver página completa" }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Prévia da página do produto" })).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "A etiqueta da peça" })).toBeVisible();
  await expect(page.getByRole("dialog").getByText("GeForce RTX 3060 Dual").first()).toBeVisible();
});

test("permite salvar rascunho sem entrar e bloqueia publicação sem login", async ({ page }) => {
  await ativarPublicacao(page);
  await preencherAteEtapa7(page);
  await page.getByLabel("Peso").fill("1.4");
  await page.getByLabel("Largura").fill("27");
  await page.getByLabel("Altura").fill("12");
  await page.getByLabel("Profundidade").fill("5");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Rascunho salvo", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Publicar anúncio" }).click();
  await expect(page).toHaveURL(/\/entrar\?volta=/);
});

test("bloqueia no servidor quando a identidade ainda não foi aprovada", async ({ page }) => {
  await entrar(page);
  const resposta = await page.evaluate(async () => {
    const response = await fetch("/api/anuncios/publicar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    return { status: response.status, body: await response.json() as { codigo?: string } };
  });
  expect(resposta.status).toBe(403);
  expect(resposta.body.codigo).toBe("identidade-nao-aprovada");
});

test("publicação aprovada pode resultar em revisão e informa o próximo passo", async ({ page }) => {
  await ativarPublicacao(page);
  await page.route("**/api/conta/verificacao", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ json: { status: "aprovado", motivo: null, documentos: { documento: true, selfie: true }, cpfVerificado: true } });
      return;
    }
    await route.continue();
  });
  await page.route("**/api/anuncios/publicar", async (route) => {
    await route.fulfill({ status: 202, json: { id: "anuncio-teste-revisao", status: "em_revisao", mensagem: "O anúncio foi encaminhado à revisão simulada." } });
  });
  await entrar(page);
  await preencherAteEtapa7(page);
  await page.getByLabel("Peso").fill("1.4");
  await page.getByLabel("Largura").fill("27");
  await page.getByLabel("Altura").fill("12");
  await page.getByLabel("Profundidade").fill("5");
  await expect(page.getByRole("button", { name: "Publicar anúncio" })).toBeEnabled();
  await page.getByRole("button", { name: "Publicar anúncio" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Seu anúncio está em revisão" })).toBeVisible();
});

test("mostra o estado publicado informado pela API simulada", async ({ page }) => {
  await ativarPublicacao(page);
  await page.route("**/api/conta/verificacao", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ json: { status: "aprovado", motivo: null, documentos: { documento: true, selfie: true }, cpfVerificado: true } });
      return;
    }
    await route.continue();
  });
  await page.route("**/api/anuncios/publicar", async (route) => {
    await route.fulfill({ status: 201, json: { id: "anuncio-teste-publicado", status: "publicado", mensagem: "Anúncio publicado no mock de teste." } });
  });
  await entrar(page);
  await preencherAteEtapa7(page);
  await page.getByLabel("Peso").fill("1.4");
  await page.getByLabel("Largura").fill("27");
  await page.getByLabel("Altura").fill("12");
  await page.getByLabel("Profundidade").fill("5");
  await page.getByRole("button", { name: "Publicar anúncio" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Seu anúncio foi publicado." })).toBeVisible();
});
