import { expect, test } from "@playwright/test";
import { mapearAvaliacaoSegura, mapearVendedorSeguro } from "@/lib/api/vendedor-publico";

test("perfil público mostra apenas dados permitidos e os anúncios ativos", async ({ page }) => {
  await page.goto("/vendedor/nanda.garimpa");
  await expect(page.getByRole("heading", { level: 1, name: "Nanda Garimpa" })).toBeVisible();
  await expect(page.getByText("@nanda.garimpa")).toBeVisible();
  await expect(page.getByText("Recife / PE")).toBeVisible();
  await expect(page.getByText(/Na plataforma desde abril de 2022/)).toBeVisible();
  await expect(page.getByText("18 vendas concluídas")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Anúncios ativos" })).toBeVisible();
  await expect(page.locator("section[aria-labelledby='anuncios-ativos-titulo'] article").first()).toBeVisible();
  await expect(page.getByText("Ainda sem avaliações").first()).toBeVisible();

  const html = await page.content();
  expect(html).not.toMatch(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/);
  expect(html).not.toMatch(/\b\d{3}[.\s]?\d{3}[.\s]?\d{3}[-\s]?\d{2}\b/);
  expect(html).not.toMatch(/Rua Privada|Avenida Particular|Rua do Sol/i);
  expect(html).not.toMatch(/seller\.metadata|"cpf"|"email"|"address"/i);
});

test("reputação como vendedor tem avaliações paginadas e como comprador tem aba própria", async ({ page }) => {
  await page.goto("/vendedor/nanda.garimpa");
  await expect(page.getByRole("tab", { name: /Como vendedor \(12\)/ })).toBeVisible();
  await expect(page.getByText("Placa em ótimo estado e bem embalada. Recomendo!")).toBeVisible();
  await page.getByRole("link", { name: "Página 2" }).click();
  await expect(page).toHaveURL(/pagina=2/);
  await expect(page.getByText("Boa comunicação e embalagem caprichada.")).toBeVisible();

  await page.getByRole("tab", { name: /Como comprador/ }).click();
  await expect(page).toHaveURL(/aba=comprador/);
  await expect(page.getByText("Ainda sem avaliações").first()).toBeVisible();
});

test("sem avaliações não mostra nota zero e perfil comprador tem reputação independente", async ({ page }) => {
  await page.goto("/vendedor/rafa.monta");
  await expect(page.getByRole("heading", { level: 1, name: "Rafa Monta" })).toBeVisible();
  await expect(page.getByText("Ainda sem avaliações").first()).toBeVisible();
  await expect(page.getByText("2 avaliações").first()).toBeVisible();
  const resumoVendedor = page.locator('dl[aria-label="Resumo público do vendedor"] dd').nth(1);
  await expect(resumoVendedor).toHaveText("Ainda sem avaliações");
  await expect(resumoVendedor).not.toContainText(/0[,\.]0(?: de 5)?/);
  await expect(page.getByRole("heading", { name: "Avaliar pedido concluído" })).toHaveCount(0);
  await page.getByRole("tab", { name: /Como comprador/ }).click();
  await expect(page.getByText("Comprador cuidadoso e pontual.")).toBeVisible();
});

test("formulário de avaliação só aparece para pedido concluído elegível e aceita teclado", async ({ page }) => {
  await page.goto("/vendedor/nanda.garimpa");
  await expect(page.getByRole("heading", { name: "Avaliar pedido concluído" })).toBeVisible();
  await expect(page.getByText(/Pedido SH-193/)).toBeVisible();

  const primeiraNota = page.getByRole("radio", { name: "1 estrela" });
  await page.getByRole("button", { name: "Enviar avaliação de demonstração" }).click();
  await expect(page.locator('p[role="alert"]')).toHaveText("Escolha uma nota de 1 a 5 estrelas.");
  await expect(primeiraNota).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "2 estrelas" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("Nota selecionada: 2 estrelas.")).toBeVisible();
  await page.getByLabel("Comentário (opcional)").fill("Bom estado e envio rápido.");
  await page.getByRole("button", { name: "Enviar avaliação de demonstração" }).click();
  await expect(page.getByRole("status")).toContainText("não foi salvo nem publicado");
  await expect(page.getByRole("button", { name: "Enviar avaliação de demonstração" })).toHaveCount(0);
});

test("perfil suspenso e vendedor inexistente recebem estados claros", async ({ page }) => {
  await page.goto("/vendedor/vendedor-suspenso");
  await expect(page.getByRole("heading", { name: "Perfil temporariamente indisponível" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Anúncios ativos" })).toHaveCount(0);

  await page.goto("/vendedor/vendedor-inexistente");
  await expect(page.getByRole("heading", { name: "Vendedor não encontrado" })).toBeVisible();
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

test("mapeadores do servidor removem dados pessoais de seller e avaliações", () => {
  const vendedor = mapearVendedorSeguro({
    id: "seller-1",
    name: "Nanda Garimpa",
    handle: "nanda.garimpa",
    created_at: "2022-04-11T12:00:00.000Z",
    metadata: {
      email: "nanda@example.com",
      cpf: "123.456.789-00",
      address: "Rua Privada, 123",
      public_profile: {
        nickname: "Nanda Garimpa",
        city: "Recife",
        state: "PE",
        email: "nanda@example.com",
        cpf: "123.456.789-00",
        address: "Rua Privada, 123",
      },
    },
  });
  expect(vendedor).toMatchObject({ id: "seller-1", nome: "Nanda Garimpa", cidade: "Recife", uf: "PE" });
  expect(JSON.stringify(vendedor)).not.toMatch(/nanda@example|123\.456\.789|Rua Privada|email|cpf|address/i);

  const avaliacao = mapearAvaliacaoSegura({
    id: "review-1",
    rating: 5,
    customer: { first_name: "cliente@example.com", last_name: "Silva", email: "cliente@example.com" },
    customer_note: "Contato cliente@example.com, CPF 123.456.789-00. Entrega na Rua do Sol, 45.",
    seller_note: "Fale com contato@example.com",
    created_at: "2025-10-10T12:00:00.000Z",
    customer_email: "cliente@example.com",
  });
  expect(avaliacao?.autor).toBe("Comprador");
  expect(JSON.stringify(avaliacao)).not.toMatch(/cliente@example|contato@example|123\.456\.789|Rua do Sol|last_name|customer_email/i);
  expect(avaliacao?.comentario).toContain("[contato removido]");
  expect(avaliacao?.comentario).toContain("[documento removido]");
  expect(avaliacao?.comentario).not.toMatch(/Rua do Sol|45/);
});
