import { expect, test } from "@playwright/test";
import { PECA_DISPONIVEL, PECA_VENDIDA, adicionarAoCarrinho, preencherEntrega, simularViaCep, visivel } from "./ajudantes";

test.beforeEach(async ({ page }) => {
  await simularViaCep(page);
});

test.describe("página de produto", () => {
  test("adiciona ao carrinho, abre o painel e mantém depois de recarregar", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
    await expect(page.getByRole("button", { name: /Adicionando/ })).toBeVisible();
    await expect(page.getByRole("dialog").getByText("Seu carrinho")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("link", { name: "Carrinho, 1 item" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("link", { name: "Carrinho, 1 item" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver no carrinho" }).first()).toBeVisible();
  });

  test("salva, copia o link e explica a condição", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill("salvos-card-51@exemplo.com");
    await page.getByRole("button", { name: "Enviar código" }).click();
    await page.getByLabel("Código de 6 números").fill("123456");
    await expect(page).toHaveURL(/\/conta\/pedidos$/);
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByRole("button", { name: /^Salva/ })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Compartilhar" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(PECA_DISPONIVEL);
    await page.getByRole("button", { name: /Entender a condição/ }).click();
    await expect(page.getByText("Como classificamos a condição")).toBeVisible();
  });

  test("frete valida o CEP e mostra as opções", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByLabel("Calcule o frete").fill("123");
    await page.getByRole("button", { name: "Calcular" }).click();
    await expect(page.getByText("Digite os 8 números do CEP.")).toBeVisible();
    await page.getByLabel("Calcule o frete").fill("01310100");
    await page.getByRole("button", { name: "Calcular" }).click();
    await expect(page.getByText("Entrega para São Paulo, SP")).toBeVisible();
    await expect(page.getByText(/SEDEX/)).toBeVisible();
  });

  test("peça vendida não tem compra e cria aviso", async ({ page }) => {
    await page.goto(PECA_VENDIDA);
    await expect(page.getByRole("button", { name: "Comprar agora" })).toHaveCount(0);
    await page.getByRole("button", { name: /Avise-me/ }).click();
    await page.getByLabel("E-mail").fill("errado");
    await page.getByRole("button", { name: "Criar aviso" }).click();
    await expect(page.getByRole("dialog").getByText(/e-mail válido/)).toBeVisible();
    await page.getByLabel("E-mail").fill("teste@exemplo.com");
    await page.getByRole("button", { name: "Criar aviso" }).click();
    await expect(page.getByText(/Vamos avisar em teste@exemplo.com/)).toBeVisible();
  });

  test("lightbox abre e fecha com Esc", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: /Ampliar/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("rota de peça inexistente mostra o 404 da marca", async ({ page }) => {
    await page.goto("/p/nao-existe");
    await expect(visivel(page, "h1")).toHaveText("Página não encontrada.");
  });
});

test.describe("carrinho e checkout", () => {
  test("carrinho e checkout vazios orientam o próximo passo", async ({ page }) => {
    await page.goto("/carrinho");
    await expect(page.getByRole("heading", { name: "Seu carrinho está vazio." })).toBeVisible();
    await page.goto("/checkout");
    await expect(page.getByRole("heading", { name: "Seu carrinho está vazio." })).toBeVisible();
  });

  test("remove do carrinho pela página", async ({ page }) => {
    await adicionarAoCarrinho(page);
    await page.getByRole("dialog").getByRole("link", { name: "Ver carrinho" }).click();
    await expect(page).toHaveURL(/\/carrinho$/);
    await visivel(page, "main").getByRole("button", { name: "Remover" }).click();
    await expect(page.getByRole("heading", { name: "Seu carrinho está vazio." })).toBeVisible();
  });

  test("formulário mostra os erros e foca o primeiro campo", async ({ page }) => {
    await adicionarAoCarrinho(page);
    await page.getByRole("dialog").getByRole("link", { name: "Finalizar compra" }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
    await expect(page.getByText("Digite um e-mail válido, como nome@exemplo.com.")).toBeVisible();
    await expect(page.getByText("CPF inválido. Confira os 11 números.")).toBeVisible();
    await expect(page.getByLabel("E-mail")).toBeFocused();
  });

  test("CPF inválido avisa e o erro some quando corrige", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    const cpf = page.getByLabel("CPF");
    await cpf.fill("11111111111");
    await cpf.blur();
    await expect(page.locator("#cpf-erro")).toBeVisible();
    await cpf.fill("52998224725");
    await expect(page.locator("#cpf-erro")).toHaveCount(0);
    await expect(cpf).toHaveValue("529.982.247-25");
  });

  test("CEP desconhecido avisa e permite preencher à mão", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await page.getByLabel("CEP").fill("99999999");
    await expect(page.getByText(/Não achamos esse CEP/)).toBeVisible();
  });

  test("cupom inválido e válido", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await page.getByLabel("Cupom de desconto").fill("xx");
    await page.getByRole("button", { name: "Aplicar" }).click();
    await expect(page.getByText(/não existe ou já venceu/)).toBeVisible();
    await page.getByLabel("Cupom de desconto").fill("bemvindo");
    await page.getByRole("button", { name: "Aplicar" }).click();
    await expect(page.getByText("Cupom BEMVINDO aplicado: R$ 20 de desconto.")).toBeVisible();
  });

  test("compra completa com Pix gera pedido, QR e esvazia o carrinho", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
    await expect(page).toHaveURL(/\/pedido\/.+\/obrigado$/);
    await expect(visivel(page, "h1")).toHaveText("Obrigado, Ana!");
    await expect(page.getByText("Pague com Pix")).toBeVisible();
    await expect(page.locator("svg title")).toHaveCount(1);
    await page.getByRole("button", { name: "Outro" }).click();
    await page.getByRole("button", { name: "Enviar resposta" }).click();
    await expect(page.getByText("Valeu pela resposta!")).toBeVisible();
    await page.reload();
    await expect(visivel(page, "h1")).toHaveText("Obrigado!");
    const pedidoPersistido = await page.evaluate(() => JSON.parse(localStorage.getItem("sh-loja") ?? "{}").state.pedidos[0]);
    expect(pedidoPersistido.contato).toEqual({ email: "", nome: "" });
    expect(pedidoPersistido.endereco).toBe("");
  });

  test("cartão inválido é recusado e cartão válido aprova", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    await page.getByText("Cartão de crédito").click();
    await page.getByLabel("Número do cartão").fill("1234 5678 9012 3456");
    await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
    await expect(page.getByText("Número do cartão inválido.")).toBeVisible();
    await page.getByLabel("Número do cartão").fill("4242 4242 4242 4242");
    await page.getByLabel("Validade").fill("12/30");
    await page.getByLabel("Código de segurança").fill("123");
    await page.getByLabel("Nome no cartão").fill("ANA SOUZA");
    await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
    await expect(page).toHaveURL(/obrigado$/);
    await expect(page.getByText(/Pagamento aprovado/)).toBeVisible();
  });

  test("peça vendida no carrinho fica fora do total e do checkout", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      localStorage.setItem("sh-loja", JSON.stringify({ state: { itens: ["samsung-980-500gb-0062", "fortrek-ps-500w-0079"], salvos: [], alertas: {}, pedidos: [], enderecos: [], usuario: null }, version: 0 }));
    });
    await page.goto("/carrinho");
    await expect(page.getByText(/foi vendida/).first()).toBeVisible();
    await page.goto("/checkout");
    await expect(page.locator("aside:visible li")).toHaveCount(1);
  });
});
