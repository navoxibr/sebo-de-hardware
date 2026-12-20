import { expect, test } from "@playwright/test";
import { avaliarCompatibilidadeGpu } from "@/lib/compatibilidade";
import type { RequisitosCompatibilidadeGpu } from "@/lib/types";

const REQUISITOS: RequisitosCompatibilidadeGpu = {
  potenciaMinimaFonteW: 550,
  conectoresRequeridos: ["8 pinos"],
  comprimentoMm: 242,
};

test.describe("regras puras do checador de GPU", () => {
  test("marca como compatível quando fonte, conector e espaço atendem", () => {
    const resultado = avaliarCompatibilidadeGpu(REQUISITOS, {
      potenciaFonteW: 650,
      conectoresDisponiveis: ["8 pinos"],
      espacoGabineteMm: 260,
    });
    expect(resultado.estado).toBe("compativel");
    expect(resultado.itens.map((item) => item.estado)).toEqual(["compativel", "compativel", "compativel"]);
  });

  test("aceita os limites exatos de potência e comprimento", () => {
    const resultado = avaliarCompatibilidadeGpu(REQUISITOS, {
      potenciaFonteW: 550,
      conectoresDisponiveis: ["8 pinos"],
      espacoGabineteMm: 242,
    });
    expect(resultado.estado).toBe("compativel");
  });

  test("marca como incompatível quando algum requisito conhecido não cabe", () => {
    const resultado = avaliarCompatibilidadeGpu(REQUISITOS, {
      potenciaFonteW: 500,
      conectoresDisponiveis: ["6 pinos"],
      espacoGabineteMm: 241,
    });
    expect(resultado.estado).toBe("incompativel");
    expect(resultado.itens.map((item) => item.estado)).toEqual(["incompativel", "incompativel", "incompativel"]);
  });

  test("dado ausente ou requisito ausente fica em atenção e explica o que não foi informado", () => {
    const entradas = avaliarCompatibilidadeGpu(REQUISITOS, {
      potenciaFonteW: null,
      conectoresDisponiveis: null,
      espacoGabineteMm: null,
    });
    const requisitos = avaliarCompatibilidadeGpu(null, {
      potenciaFonteW: 650,
      conectoresDisponiveis: ["8 pinos"],
      espacoGabineteMm: 260,
    });
    expect(entradas.estado).toBe("atencao");
    expect(requisitos.estado).toBe("atencao");
    expect([...entradas.itens, ...requisitos.itens].every((item) => item.estado === "atencao")).toBe(true);
    expect(entradas.itens.every((item) => /não informad/.test(item.motivo.toLocaleLowerCase("pt-BR")))).toBe(true);
  });
});

test.describe("página do anúncio e checador", () => {
  test("GPU mostra detalhes, faixa, confiança, checador e CTAs de conversa/proposta", async ({ page }) => {
    await page.goto("/p/nvidia-geforce-rtx-3060-12gb-0007?oferta=p0007-demo-bom");
    await expect(page.getByRole("heading", { level: 1, name: "GeForce RTX 3060 12GB" })).toBeVisible();
    await expect(page.getByTestId("comparacao-referencia")).toContainText("Faixa de referência: R$ 1.250 a R$ 1.390");
    await expect(page.getByText("Dentro da faixa informada")).toBeVisible();
    await expect(page.getByText("Dados de demonstração", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "Ficha da peça" }).click();
    await expect(page.getByRole("heading", { name: "Detalhes informados no anúncio" })).toBeVisible();
    await expect(page.getByText("Marcas leves no backplate")).toBeVisible();
    await expect(page.getByText("Acessórios")).toBeVisible();
    await expect(page.getByText("Nota fiscal")).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver perfil e avaliações" })).toHaveAttribute("href", /aba=vendedor#avaliacoes/);
    await expect(page.getByRole("link", { name: "Perguntar ao vendedor" })).toHaveAttribute("href", /\/conta\/mensagens\?anuncio=p0007/);
    await expect(page.getByRole("link", { name: "Fazer proposta" })).toHaveAttribute("href", /acao=proposta/);
    await expect(page.getByText(/garantia/i)).toHaveCount(0);
  });

  test("checador atualiza os estados no limite exato e quando falta requisito", async ({ page }) => {
    await page.goto("/p/nvidia-geforce-rtx-3060-12gb-0007");
    await page.getByRole("tab", { name: "Compatibilidade" }).click();
    const painel = page.getByRole("tabpanel", { name: "Compatibilidade" });
    await expect(painel.getByText("Potência da fonte não informada.")).toBeVisible();
    await expect(painel.getByText("Conectores da fonte não informados.")).toBeVisible();
    await expect(painel.getByText("Espaço disponível no gabinete não informado.")).toBeVisible();
    await expect(painel.getByText("Confira os dados").first()).toBeVisible();

    await painel.getByRole("spinbutton", { name: "Potência da fonte (W)" }).fill("550");
    await painel.getByRole("checkbox", { name: "8 pinos", exact: true }).check();
    await painel.getByRole("spinbutton", { name: "Espaço no gabinete (mm)" }).fill("242");
    await expect(painel.getByText("Compatível").first()).toBeVisible();
    await expect(painel.getByText("Sua fonte tem 550 W; o mínimo informado é 550 W.")).toBeVisible();
    await expect(painel.getByText("Há 242 mm disponíveis; a placa mede 242 mm.")).toBeVisible();

    await painel.getByRole("spinbutton", { name: "Potência da fonte (W)" }).fill("500");
    await expect(painel.getByText("Não compatível").first()).toBeVisible();
    await expect(painel.getByText(/abaixo do mínimo informado/)).toBeVisible();
  });

  test("SSD mostra dados do anúncio e não recebe a aba Compatibilidade", async ({ page }) => {
    await page.goto("/p/samsung-980-500gb-0062");
    await expect(page.getByRole("tab", { name: "Compatibilidade" })).toHaveCount(0);
    await page.getByRole("tab", { name: "Ficha da peça" }).click();
    await expect(page.getByText("Dissipador original")).toBeVisible();
    await expect(page.getByText("Não", { exact: true })).toBeVisible();
  });
});
