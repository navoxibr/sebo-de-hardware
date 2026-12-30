import { expect, test } from "@playwright/test";
import { POST as revalidar } from "@/app/api/revalidate/route";
import { denunciarAnuncioSebo } from "@/lib/api/conta/denuncia";
import { mapearDadosModeloApi } from "@/lib/api/http/mapeador";
import type { ProdutoApi } from "@/lib/api/http/esquemas";
import { mapearProdutoSebo, mapearRegrasSebo, respostaRegrasSeboSchema, slugDoModelo, type ProdutoSebo } from "@/lib/api/http/sebo";
import { consultarApi } from "@/lib/api/http/cliente";
import { produtoEstaDisponivel } from "@/lib/types";
import { z } from "zod";

const produtoApi = {
  id: "prod_gpu_3070",
  title: "MSI GeForce RTX 3070 Ventus",
  handle: "msi-geforce-rtx-3070-ventus",
  categories: [{ handle: "placas-de-video", name: "Placas de vídeo" }],
  product_attribute_values: [
    { name: "8 GB", attribute: { name: "Memória", handle: "memoria" } },
  ],
  metadata: {
    marca: "MSI",
    modelo: "GeForce RTX 3070 Ventus",
    preco_novo: 2499.9,
    especificacoes: { Consumo: "220 W", Slot: "PCIe 4.0" },
  },
  created_at: "2026-12-01T12:00:00.000Z",
} satisfies ProdutoApi;

const produtoSebo: ProdutoSebo = {
  id: "offer_01kfr5xgp7b9kq8vny2t3w4x5z",
  slug: "msi-geforce-rtx-3070-ventus-01kfr5xgp7b9kq8vny2t3w4x5z",
  categoria: "gpu",
  marca: "MSI",
  modelo: "GeForce RTX 3070 Ventus",
  condicao: { codigo: "muito-bom", nome: "Muito bom" },
  status: "disponivel",
  preco: 129_990,
  precoPix: 116_991,
  precoNovo: 249_990,
  economiaPercentual: 53,
  etiqueta: [{ rotulo: "Memória", valor: "8 GB" }],
  codigo: "SH-000032",
  especificacoes: { Memória: "8 GB", Consumo: "220 W" },
  testes: [{ nome: "Estresse", resultado: "aprovado", detalhe: "30 minutos", origem: "vendedor" }],
  ficha: {
    usoMineracao: "nunca",
    defeitos: "Marcas no backplate. Contato vendedor@exemplo.test",
    reparos: null,
    notaFiscal: true,
    acessorios: ["Caixa original"],
  },
  imagens: [],
  fotosIlustrativas: false,
  vendedor: { id: "sel_1", nome: "Oficina do PC", handle: "oficina-do-pc" },
  criadoEm: "2026-12-10T12:00:00.000Z",
};

const regrasSebo = mapearRegrasSebo({
  regras: { descontoPixPercentual: 10, diasParaContestar: 7, formasDePagamento: ["pix"] },
});

test("mapeia a peça da API sem recalcular os preços e usa o slug do modelo", () => {
  const produto = mapearProdutoSebo(produtoSebo, regrasSebo);
  expect(produto).toMatchObject({
    id: produtoSebo.id,
    slug: "msi-geforce-rtx-3070-ventus",
    categoria: "placas-de-video",
    condicao: "muito-bom",
    status: "disponivel",
    preco: 129_990,
    precoPix: 116_991,
    economiaPercentual: 53,
    precoNovo: 249_990,
    parcelas: [{ quantidade: 1, valor: 129_990, taxaJuros: 0 }],
    vendedor: { id: "sel_1", nome: "Oficina do PC", identificador: "oficina-do-pc", slug: "oficina-do-pc" },
  });
  expect(produto?.etiqueta).toHaveLength(3);
  expect(produto?.etiqueta[0]).toEqual({ rotulo: "Memória", valor: "8 GB" });
  expect(produto?.detalhesAnuncio).toMatchObject({ acessorios: ["Caixa original"], notaFiscal: "sim", usadaEmMineracao: false });
  expect(JSON.stringify(produto)).not.toContain("vendedor@exemplo.test");
});

test("deixa de fora a peça com categoria ou condição que a loja não conhece", () => {
  expect(mapearProdutoSebo({ ...produtoSebo, categoria: "geladeiras" }, regrasSebo)).toBeNull();
  expect(mapearProdutoSebo({ ...produtoSebo, categoria: null }, regrasSebo)).toBeNull();
  expect(mapearProdutoSebo({ ...produtoSebo, condicao: null }, regrasSebo)).toBeNull();
});

test("tira do slug só o identificador da unidade", () => {
  expect(slugDoModelo(produtoSebo.slug)).toBe("msi-geforce-rtx-3070-ventus");
  expect(slugDoModelo("msi-geforce-rtx-3070-ventus")).toBe("msi-geforce-rtx-3070-ventus");
});

test("mapeia as regras da API com Pix como único pagamento", () => {
  expect(regrasSebo).toMatchObject({
    descontoPix: 0.1,
    prazoContestacaoDias: 7,
    meiosPagamento: ["pix"],
    parcelas: [{ quantidade: 1, taxaJuros: 0 }],
  });
  expect(respostaRegrasSeboSchema.safeParse({ regras: {} }).success).toBe(false);
});

test("mapeia os requisitos de compatibilidade da GPU por allowlist", () => {
  const modelo = mapearDadosModeloApi({
    ...produtoApi,
    metadata: {
      ...produtoApi.metadata,
      compatibilidade_gpu: { potencia_minima_fonte_w: 550, conectores_requeridos: ["8 pinos"], comprimento_mm: 242 },
    },
  });
  expect(modelo.compatibilidadeGpu).toEqual({ potenciaMinimaFonteW: 550, conectoresRequeridos: ["8 pinos"], comprimentoMm: 242 });
});

test("peça reservada não é comprável", () => {
  const reservada = mapearProdutoSebo({ ...produtoSebo, status: "reservado" }, regrasSebo);
  expect(reservada?.status).toBe("reservado");
  expect(produtoEstaDisponivel(reservada!.status)).toBe(false);
});

test("denúncia no modo de demonstração não diz que foi registrada", async ({ request }) => {
  const resposta = await request.post("/api/anuncios/denuncia", {
    data: { anuncioId: "offer_1", motivo: "outro", descricao: "Teste" },
  });
  expect(resposta.status()).toBe(202);
  expect(await resposta.json()).toEqual({ estado: "demonstracao", persistida: false });
});

test("denúncia na API vai para a moderação com o motivo do contrato e o login do comprador", async () => {
  const chamadas: { url: string; init?: RequestInit }[] = [];
  const fetchOriginal = globalThis.fetch;
  const ambiente = { url: process.env.SEBO_API_URL, chave: process.env.SEBO_API_PUBLISHABLE_KEY };
  process.env.SEBO_API_URL = "http://api.teste";
  process.env.SEBO_API_PUBLISHABLE_KEY = "pk_teste";
  globalThis.fetch = async (url, init) => {
    chamadas.push({ url: String(url), init });
    return Response.json({ denuncia: { id: "den_1" } }, { status: 201 });
  };
  try {
    await denunciarAnuncioSebo("token-do-comprador", { anuncioId: "offer_1", motivo: "anuncio-duplicado", descricao: "Igual ao outro" });
  } finally {
    globalThis.fetch = fetchOriginal;
    if (ambiente.url === undefined) delete process.env.SEBO_API_URL;
    else process.env.SEBO_API_URL = ambiente.url;
    if (ambiente.chave === undefined) delete process.env.SEBO_API_PUBLISHABLE_KEY;
    else process.env.SEBO_API_PUBLISHABLE_KEY = ambiente.chave;
  }
  expect(chamadas).toHaveLength(1);
  expect(chamadas[0].url).toBe("http://api.teste/store/sebo/denuncias");
  expect(new Headers(chamadas[0].init?.headers).get("authorization")).toBe("Bearer token-do-comprador");
  expect(JSON.parse(String(chamadas[0].init?.body))).toEqual({
    tipo: "anuncio",
    alvoId: "offer_1",
    motivo: "outro",
    comentario: "Anúncio duplicado: Igual ao outro",
  });
});

test("rejeita revalidação com segredo incorreto antes de invalidar tags", async () => {
  const original = process.env.SEBO_REVALIDATE_SECRET;
  process.env.SEBO_REVALIDATE_SECRET = "segredo-de-teste";
  try {
    const response = await revalidar(new Request("http://localhost/api/revalidate", {
      method: "POST",
      headers: { "content-type": "application/json", "x-revalidate-secret": "incorreto" },
      body: JSON.stringify({ tags: ["products"] }),
    }));
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ erro: "Credencial inválida." });
  } finally {
    if (original === undefined) delete process.env.SEBO_REVALIDATE_SECRET;
    else process.env.SEBO_REVALIDATE_SECRET = original;
  }
});

test("cliente HTTP envia a chave publicável somente na chamada do servidor", async () => {
  const apiUrlOriginal = process.env.SEBO_API_URL;
  const chaveOriginal = process.env.SEBO_API_PUBLISHABLE_KEY;
  const fetchOriginal = globalThis.fetch;
  let chaveEnviada: string | null = null;
  process.env.SEBO_API_URL = "https://api.exemplo.test";
  process.env.SEBO_API_PUBLISHABLE_KEY = "pk-de-teste";
  globalThis.fetch = async (_input, init) => {
    chaveEnviada = new Headers(init?.headers).get("x-publishable-api-key");
    return Response.json({ ok: true });
  };
  try {
    const resposta = await consultarApi("store/test", {}, z.object({ ok: z.boolean() }));
    expect(resposta.ok).toBe(true);
    expect(chaveEnviada).toBe("pk-de-teste");
  } finally {
    globalThis.fetch = fetchOriginal;
    if (apiUrlOriginal === undefined) delete process.env.SEBO_API_URL;
    else process.env.SEBO_API_URL = apiUrlOriginal;
    if (chaveOriginal === undefined) delete process.env.SEBO_API_PUBLISHABLE_KEY;
    else process.env.SEBO_API_PUBLISHABLE_KEY = chaveOriginal;
  }
});
