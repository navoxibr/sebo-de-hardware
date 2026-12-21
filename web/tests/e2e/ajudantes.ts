import { expect, type Page } from "@playwright/test";

/** Peças do catálogo mock (gerado de forma determinística). */
export const PECA_DISPONIVEL = "/p/samsung-980-500gb-0062";
export const PECA_VENDIDA = "/p/fortrek-ps-500w-0079";
export const MODELO_COM_DADOS = "/modelo/nvidia-geforce-rtx-3060-12gb-0007";
export const MODELO_SEM_ANUNCIOS = "/modelo/nvidia-geforce-rtx-3070-8gb-0009";

/** ViaCEP sai da rede; nos testes a resposta é fixa para o resultado não depender da internet. */
export async function simularViaCep(page: Page) {
  await page.route("https://viacep.com.br/**", (route) => {
    const cep = route.request().url().match(/ws\/(\d+)/)?.[1];
    return route.fulfill({
      json:
        cep === "99999999"
          ? { erro: true }
          : { logradouro: "Avenida Paulista", bairro: "Bela Vista", localidade: "São Paulo", uf: "SP" },
    });
  });
}

/** O Next mantém páginas anteriores montadas e ocultas: sempre olhar só o que está visível. */
export const visivel = (page: Page, seletor: string) => page.locator(`${seletor}:visible`);

export async function adicionarAoCarrinho(page: Page, rota = PECA_DISPONIVEL) {
  await page.goto(rota);
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await expect(page.getByRole("dialog").getByText("Seu carrinho")).toBeVisible();
}

export async function preencherEntrega(page: Page) {
  await page.getByLabel("E-mail").fill("ana@exemplo.com");
  await page.getByLabel("Nome completo").fill("Ana Souza");
  await page.getByLabel("CPF").fill("52998224725");
  await page.getByLabel("CEP").fill("01310100");
  await expect(page.getByLabel("Endereço", { exact: true })).toHaveValue("Avenida Paulista");
  await page.getByLabel("Número").fill("100");
  const grupos = page.getByRole("radiogroup", { name: /Entrega de/ });
  await expect.poll(async () => (await grupos.count()) > 0 || (await page.getByText("Envio direto", { exact: true }).count()) > 0).toBe(true);
  const quantidade = await grupos.count();
  if (quantidade === 0) {
    await expect(page.getByText("Envio direto", { exact: true }).first()).toBeVisible();
    return;
  }
  await expect(grupos.first()).toBeVisible();
  for (let indice = 0; indice < quantidade; indice += 1) {
    const resposta = page.waitForResponse((item) => item.url().includes("/api/checkout/cotacao") && item.request().method() === "POST");
    await grupos.nth(indice).getByRole("radio").first().click();
    await resposta;
    await expect(grupos.nth(indice)).toBeVisible();
  }
}
