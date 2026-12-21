import { test } from "@playwright/test";

const faltamVariaveis = [
  ["SEBO_API_URL", process.env.SEBO_API_URL],
  ["SEBO_API_PUBLISHABLE_KEY", process.env.SEBO_API_PUBLISHABLE_KEY],
  ["SEBO_API_REGION_ID", process.env.SEBO_API_REGION_ID],
  ["SEBO_E2E_API_SEED_ID", process.env.SEBO_E2E_API_SEED_ID],
].filter(([, valor]) => !valor?.trim()).map(([nome]) => nome);

function motivoPendente(cards: string) {
  const ambiente = faltamVariaveis.length
    ? `Ambiente sem ${faltamVariaveis.join(", ")}. `
    : "Ambiente HTTP e seed identificados. ";
  return `${ambiente}Aguarda contratos de homologação, seed isolado e endpoint de teste da API (${cards}); nenhum fluxo foi executado como sucesso.`;
}

test("login por código usa resposta do endpoint de teste da API", async () => {
  test.skip(true, motivoPendente("Back #37"));
});

test("compra uma peça do seed e paga com Pix aprovado pela API", async () => {
  test.skip(true, motivoPendente("Back #33 e #43"));
});

test("confirma recebimento usando o pedido criado nesta execução", async () => {
  test.skip(true, motivoPendente("Back #45"));
});

test("abre disputa com o pedido e evidência do seed desta execução", async () => {
  test.skip(true, motivoPendente("Back #47, #10 e #11"));
});

test("publica anúncio pelo fluxo de homologação autorizado", async () => {
  test.skip(true, motivoPendente("Back #35; publicar continua desligado até confirmar o modelo de venda (#55)"));
});
