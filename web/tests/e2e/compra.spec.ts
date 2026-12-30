import { expect, test } from "@playwright/test";
import { PECA_DISPONIVEL, PECA_VENDIDA, adicionarAoCarrinho, preencherEntrega, simularViaCep, visivel } from "./ajudantes";

test.beforeEach(async ({ page }) => {
  await simularViaCep(page);
});

test.describe("página de produto", () => {
  test("adiciona ao carrinho, abre o painel e mantém depois de recarregar", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
    await expect(page.getByRole("dialog").getByText("Seu carrinho")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("link", { name: "Carrinho, 1 item" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("link", { name: "Carrinho, 1 item" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver no carrinho" }).first()).toBeVisible();
    const cookie = (await page.context().cookies()).find((item) => item.name === "sebo_carrinho");
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });
    const estado = await page.evaluate(() => JSON.parse(localStorage.getItem("sh-loja") ?? "{}").state);
    expect(estado.itens).toBeUndefined();
    expect(estado.pedidos).toBeUndefined();
  });

  test("salva, copia o link e explica a condição", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    // O Chrome do macOS abre o menu do sistema; aqui o que interessa é a cópia do link.
    await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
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
    await expect(page.getByText("Econômico")).toBeVisible();
    await expect(page.getByText("Expresso")).toBeVisible();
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
    await expect(page).toHaveURL(/\/checkout\/direto$/);
    const cpf = page.getByLabel("CPF");
    await cpf.fill("11111111111");
    await cpf.blur();
    await expect(page.locator("#cpf-erro")).toBeVisible();
    await cpf.fill("52998224725");
    await expect(page.locator("#cpf-erro")).toHaveCount(0);
    await expect(cpf).toHaveValue("529.982.247-25");
  });

  test("comprar agora usa só a peça do anúncio e preserva o carrinho existente", async ({ page, context }) => {
    await adicionarAoCarrinho(page);
    await page.goto("/p/kingston-a400-240gb-0049");
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await expect(page).toHaveURL(/\/checkout\/direto$/);
    await expect(page.getByText(/Compra direta: só esta peça entra no pedido/)).toBeVisible();

    const carrinhos = await page.evaluate(async () => {
      const direto = await (await fetch("/api/checkout/compra-direta", { cache: "no-store" })).json();
      const normal = await (await fetch("/api/carrinho", { cache: "no-store" })).json();
      return { direto: direto.itens.map((item: { slug: string }) => item.slug), normal: normal.itens.map((item: { slug: string }) => item.slug) };
    });
    expect(carrinhos.direto).toEqual(["kingston-a400-240gb-0049"]);
    expect(carrinhos.normal).toEqual(["samsung-980-500gb-0062"]);
    expect(await context.cookies()).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: "sebo_compra_direta", httpOnly: true, path: "/api", sameSite: "Lax" }),
    ]));

    await preencherEntrega(page);
    await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
    await expect(page).toHaveURL(/\/pedido\/.+\/obrigado$/);
    const itensRestantes = await page.evaluate(async () => (await (await fetch("/api/carrinho", { cache: "no-store" })).json()).itens.map((item: { slug: string }) => item.slug));
    expect(itensRestantes).toEqual(["samsung-980-500gb-0062"]);
    expect((await context.cookies()).some((cookie) => cookie.name === "sebo_compra_direta")).toBe(false);
  });

  test("CEP desconhecido avisa e permite preencher à mão", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await page.getByLabel("CEP").fill("99999999");
    await expect(page.getByText(/Não achamos esse CEP/).first()).toBeVisible();
  });

  test("cupom inválido e válido", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    await page.getByLabel("Cupom de desconto").fill("xx");
    await page.getByRole("button", { name: "Aplicar" }).click();
    await expect(page.getByText(/não existe ou já venceu/)).toBeVisible();
    await page.getByLabel("Cupom de desconto").fill("bemvindo");
    await page.getByRole("button", { name: "Aplicar" }).click();
    await expect(page.getByText("Cupom BEMVINDO aplicado: R$ 20 de desconto.")).toBeVisible();
  });

  test("cotação com uma opção mostra envio direto sem seletor", async ({ page }) => {
    await page.route("**/api/checkout/cotacao", async (route) => {
      const resposta = await route.fetch();
      const cotacao = await resposta.json() as {
        grupos: { opcoes: { id: string; valor: number }[]; selecionada?: string }[];
        totais: { subtotal: number; frete: number | null; desconto: number; total: number | null };
        pronta: boolean;
      };
      const unica = cotacao.grupos[0].opcoes[0];
      cotacao.grupos[0].opcoes = [unica];
      cotacao.grupos[0].selecionada = unica.id;
      cotacao.totais.frete = unica.valor;
      cotacao.totais.total = cotacao.totais.subtotal + unica.valor - cotacao.totais.desconto;
      cotacao.pronta = true;
      await route.fulfill({ response: resposta, json: cotacao });
    });
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    await expect(page.getByRole("radiogroup", { name: /Entrega de/ })).toHaveCount(0);
    await expect(page.getByText("Envio direto", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /Finalizar compra · R\$/ })).toBeEnabled();
  });

  test("cotação só com Pix esconde cupom e outros meios", async ({ page }) => {
    await page.route("**/api/checkout/cotacao", async (route) => {
      const resposta = await route.fetch();
      const cotacao = await resposta.json() as { meiosDisponiveis: string[]; promocoesAtivas: boolean };
      cotacao.meiosDisponiveis = ["pix"];
      cotacao.promocoesAtivas = false;
      await route.fulfill({ response: resposta, json: cotacao });
    });
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    await expect(page.getByRole("radio", { name: /Pix/ })).toBeChecked();
    await expect(page.getByRole("radio", { name: /Boleto/ })).toHaveCount(0);
    await expect(page.getByLabel("Cupom de desconto")).toHaveCount(0);
  });

  test("API anuncia cartão, mas o checkout mantém o cartão bloqueado sem gateway", async ({ page }) => {
    await page.route("**/api/checkout/cotacao", async (route) => {
      const resposta = await route.fetch();
      const cotacao = await resposta.json() as { meiosDisponiveis: string[]; cartaoDisponivel: boolean };
      cotacao.meiosDisponiveis = ["pix", "cartao"];
      cotacao.cartaoDisponivel = false;
      await route.fulfill({ response: resposta, json: cotacao });
    });
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    await expect(page.getByRole("radio", { name: /Cartão de crédito.*Em breve/ })).toBeDisabled();
    await expect(page.getByLabel(/Número do cartão|Validade|Código de segurança|Nome no cartão/)).toHaveCount(0);
  });

  test("compra completa com Pix gera pedido, QR e esvazia o carrinho", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
    await expect(page).toHaveURL(/\/pedido\/.+\/obrigado$/);
    await expect(visivel(page, "h1")).toHaveText("Obrigado, Ana!");
    await expect(page.getByText("Pague com Pix")).toBeVisible();
    await expect(page.getByText(/Vence em .*horário local/)).toBeVisible();
    await expect(page.locator("svg title")).toHaveCount(1);
    await page.getByRole("button", { name: "Outro" }).click();
    await page.getByRole("button", { name: "Enviar resposta" }).click();
    await expect(page.getByText("Valeu pela resposta!")).toBeVisible();
    await page.reload();
    await expect(visivel(page, "h1")).toHaveText("Obrigado, Ana!");
    const estado = await page.evaluate(() => JSON.parse(localStorage.getItem("sh-loja") ?? "{}").state);
    expect(estado.itens).toBeUndefined();
    expect(estado.pedidos).toBeUndefined();
  });

  test("contagem do Pix recalcula pela expiração ao voltar à aba", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    await page.getByRole("button", { name: /Finalizar compra · R\$/ }).click();
    await expect(page).toHaveURL(/\/pedido\/.+\/obrigado$/);
    await expect(page.getByText(/Pague em até/)).toBeVisible();

    const expiraEm = await page.evaluate(async () => {
      const id = location.pathname.match(/pedido\/([^/]+)/)?.[1];
      if (!id) throw new Error("O pedido não está na URL.");
      const resposta = await fetch(`/api/pedidos/${encodeURIComponent(id)}`);
      const pedido = await resposta.json() as { pix?: { expiraEm: string } };
      if (!pedido.pix) throw new Error("A API não devolveu o prazo do Pix.");
      return pedido.pix.expiraEm;
    });

    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
      document.dispatchEvent(new Event("visibilitychange"));
    });

    const exibido = await page.getByText(/Pague em até/).innerText();
    const tempo = exibido.match(/(\d{2}):(\d{2}):(\d{2})/);
    const segundosExibidos = tempo ? Number(tempo[1]) * 3600 + Number(tempo[2]) * 60 + Number(tempo[3]) : NaN;
    const segundosCorretos = await page.evaluate((data) => Math.ceil((Date.parse(data) - Date.now()) / 1000), expiraEm);
    expect(Math.abs(segundosExibidos - segundosCorretos)).toBeLessThanOrEqual(1);
  });

  test("cartão fica indisponível sem gateway e a loja não pede PAN nem CVV", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    await expect(page.getByRole("radio", { name: /Cartão de crédito/ })).toBeDisabled();
    await expect(page.getByLabel(/Número do cartão|Validade|Código de segurança|Nome no cartão/)).toHaveCount(0);
    await expect(page.getByText(/O cartão estará disponível quando houver uma integração segura/)).toBeVisible();
    const resposta = await page.evaluate(async () => {
      const retorno = await fetch("/api/pedidos", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "ana@exemplo.com", nome: "Ana Souza", cpf: "52998224725",
          endereco: { cep: "01310100", rua: "Avenida Paulista", numero: "100", complemento: "", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" },
          pagamento: "cartao", fretes: {},
        }),
      });
      return { status: retorno.status, corpo: await retorno.json() };
    });
    expect(resposta).toMatchObject({ status: 409, corpo: { codigo: "gateway-indisponivel" } });
  });

  test("duplo envio usa a mesma chave e abre um único pedido", async ({ page }) => {
    const ids: string[] = [];
    page.on("response", async (resposta) => {
      if (resposta.url().endsWith("/api/pedidos") && resposta.request().method() === "POST") {
        const corpo = await resposta.json() as { pedido?: { id: string } };
        if (corpo.pedido?.id) ids.push(corpo.pedido.id);
      }
    });
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    await page.locator('form[aria-label="Finalizar compra"]').evaluate((form: HTMLFormElement) => {
      form.requestSubmit();
      form.requestSubmit();
    });
    await expect(page).toHaveURL(/\/pedido\/.+\/obrigado$/);
    await expect.poll(() => ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(1);
  });

  test("cotação agrupa dois vendedores e exige um frete por grupo", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
    await page.goto("/p/kingston-a400-240gb-0049");
    await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
    await page.goto("/checkout");
    await preencherEntrega(page);
    await expect(page.getByRole("radiogroup", { name: /Entrega de/ })).toHaveCount(2);
    await expect(page.getByText(/Os vendedores enviam separadamente/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Finalizar compra · R\$/ })).toBeEnabled();
  });

  test("boleto gera linha digitável e PDF de demonstração", async ({ page }) => {
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    const respostaCotacao = page.waitForResponse((item) => item.url().includes("/api/checkout/cotacao") && item.request().method() === "POST");
    await page.getByRole("radio", { name: /Boleto/ }).click();
    await respostaCotacao;
    await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
    await expect(page).toHaveURL(/\/pedido\/.+\/obrigado$/);
    await expect(page.getByText("Boleto de demonstração. Não pague este documento.")).toBeVisible();
    await expect(page.locator("section[aria-labelledby='boleto'] p.font-mono")).toContainText("00000.00000");
    const baixar = page.waitForEvent("download");
    await page.getByRole("link", { name: "Baixar boleto em PDF" }).click();
    expect(await (await baixar).failure()).toBeNull();
  });

  test("Pix pausa em aba oculta e para quando a API confirma pagamento", async ({ page }) => {
    let consultas = 0;
    await page.route("**/api/pedidos/*", async (route) => {
      if (route.request().method() !== "GET") return route.continue();
      consultas += 1;
      const resposta = await route.fetch();
      const pedido = await resposta.json() as { statusPagamento: string };
      if (consultas >= 2) pedido.statusPagamento = "pago";
      await route.fulfill({ response: resposta, json: pedido });
    });
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
    await expect(page).toHaveURL(/\/pedido\/.+\/obrigado$/);
    await expect.poll(() => consultas).toBe(1);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForTimeout(5200);
    expect(consultas).toBe(1);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(page.getByText("O pagamento foi confirmado pela API.")).toBeVisible();
    await page.waitForTimeout(5200);
    expect(consultas).toBe(2);
  });

  test("Pix vencido pode ser regenerado", async ({ page }) => {
    await page.route("**/api/pedidos/*", async (route) => {
      if (route.request().method() !== "GET") return route.continue();
      const resposta = await route.fetch();
      const pedido = await resposta.json() as { statusPagamento: string };
      pedido.statusPagamento = "expirado";
      await route.fulfill({ response: resposta, json: pedido });
    });
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await preencherEntrega(page);
    await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
    await expect(page).toHaveURL(/\/pedido\/.+\/obrigado$/);
    await expect(page.getByText("Este Pix venceu.")).toBeVisible();
    await page.getByRole("button", { name: "Gerar outro Pix" }).click();
    await expect(page.getByText(/Pague em até/)).toBeVisible();
    await expect(page.locator("svg title")).toHaveCount(1);
  });

  test("peça que some ao confirmar o pedido é removida e o total se atualiza", async ({ page }) => {
    await adicionarAoCarrinho(page);
    await page.getByRole("dialog").getByRole("link", { name: "Finalizar compra" }).click();
    await preencherEntrega(page);
    await page.route("**/api/pedidos", (route) => route.fulfill({
      status: 409,
      contentType: "application/json",
      body: JSON.stringify({ erro: "Uma ou mais peças ficaram indisponíveis.", codigo: "itens-indisponiveis", detalhes: { slugs: ["samsung-980-500gb-0062"] } }),
    }));
    await page.getByRole("button", { name: /Finalizar compra ·/ }).click();
    await expect(page.getByRole("heading", { name: "Seu carrinho está vazio." })).toBeVisible();
    const carrinho = await page.evaluate(async () => (await (await fetch("/api/carrinho", { cache: "no-store" })).json()).itens);
    expect(carrinho).toEqual([]);
  });

  test("peça vendida no carrinho fica fora do total e do checkout", async ({ page }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem("__legacy_cart_seeded")) return;
      sessionStorage.setItem("__legacy_cart_seeded", "1");
      localStorage.setItem("sh-loja", JSON.stringify({ state: { itens: ["samsung-980-500gb-0062", "fortrek-ps-500w-0079"], salvos: [], alertas: {}, pedidos: [], enderecos: [], usuario: null }, version: 0 }));
    });
    await page.goto("/carrinho");
    await expect(page.getByText(/foi vendida/).first()).toBeVisible();
    await page.goto("/checkout");
    await preencherEntrega(page);
    await expect(page.locator("aside:visible li")).toHaveCount(1);
    await expect(page.getByText(/ficaram reservada\(s\) ou foram vendidas/)).toBeVisible();
    await page.getByRole("button", { name: "Remover indisponíveis" }).click();
    await expect(page.getByText(/ficaram reservada\(s\) ou foram vendidas/)).toHaveCount(0);
    await expect(page.locator("aside:visible li")).toHaveCount(1);
  });

  test("sem opção de frete para o CEP, o checkout explica o bloqueio", async ({ page }) => {
    await page.route("https://viacep.com.br/**", (route) => route.fulfill({ json: { logradouro: "Avenida Paulista", bairro: "Bela Vista", localidade: "São Paulo", uf: "SP" } }));
    await page.goto(PECA_DISPONIVEL);
    await page.getByRole("button", { name: "Comprar agora" }).click();
    await page.getByLabel("E-mail").fill("ana@exemplo.com");
    await page.getByLabel("Nome completo").fill("Ana Souza");
    await page.getByLabel("CPF").fill("52998224725");
    await page.getByLabel("CEP").fill("99999999");
    await expect(page.getByText(/Não há opções de entrega para esse CEP/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Finalizar compra · frete pendente/ })).toBeEnabled();
  });
});
