import { expect, test } from "@playwright/test";
import { PECA_DISPONIVEL, PECA_VENDIDA } from "./ajudantes";

test("mostra os dados públicos do vendedor em anúncios disponíveis e vendidos", async ({ page }) => {
  for (const rota of [PECA_DISPONIVEL, PECA_VENDIDA]) {
    await page.goto(rota);
    const vendedor = page.locator('[data-slot="vendedor"]');
    await expect(vendedor.getByRole("heading", { name: "Vendido por" })).toBeVisible();
    await expect(vendedor.getByText(/@(?:nanda\.garimpa|rafa\.monta|jo\.garimpo)/)).toBeVisible();
    await expect(vendedor.getByText(/(?:Recife \/ PE|Campinas \/ SP|Salvador \/ BA)/)).toBeVisible();
    await expect(vendedor.getByText(/na plataforma desde/)).toBeVisible();
    await expect(vendedor.getByRole("button", { name: "Denunciar anúncio" })).toBeVisible();

    const html = await page.content();
    expect(html).not.toMatch(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/);
    expect(html).not.toMatch(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/);
    await page.getByRole("tab", { name: "Ficha da peça" }).click();
    await expect(page.getByText("Ficha informada pelo vendedor.")).toBeVisible();
    await expect(page.getByText("Anunciado em")).toBeVisible();
    await expect(page.getByText("Chegou em")).toHaveCount(0);
  }
});

test("denúncia mostra sucesso no mock com aviso de que não foi persistida", async ({ page }) => {
  await page.goto(PECA_DISPONIVEL);
  await page.locator('[data-slot="vendedor"]').getByRole("button", { name: "Denunciar anúncio" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Denunciar anúncio" })).toBeVisible();
  await dialog.getByRole("radio", { name: "Informação incorreta" }).click();
  await dialog.getByLabel("Descrição (opcional)").fill("O código do anúncio não corresponde à peça.");
  await dialog.getByRole("button", { name: "Enviar denúncia" }).click();
  await expect(dialog.getByRole("status")).toContainText("modo de demonstração");
  await expect(dialog.getByRole("status")).toContainText("não foi salvo nem encaminhado");
});

test("denúncia mostra erro e permite corrigir ou tentar novamente", async ({ page }) => {
  await page.route("**/api/anuncios/denuncia", (route) => route.fulfill({
    status: 503,
    contentType: "application/json",
    body: JSON.stringify({ erro: "O envio de denúncias ainda não está disponível." }),
  }));
  await page.goto(PECA_DISPONIVEL);
  await page.locator('[data-slot="vendedor"]').getByRole("button", { name: "Denunciar anúncio" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radio", { name: "Outro motivo" }).click();
  await dialog.getByRole("button", { name: "Enviar denúncia" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Não foi possível enviar a denúncia agora. Tente novamente mais tarde.");
  await expect(dialog.getByRole("button", { name: "Enviar denúncia" })).toBeEnabled();
  await expect(dialog.getByRole("radio", { name: "Outro motivo" })).toHaveAttribute("aria-checked", "true");
});
