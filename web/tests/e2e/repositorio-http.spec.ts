import { expect, test } from "@playwright/test";
import { POST as revalidar } from "@/app/api/revalidate/route";
import { mapearOfertaProduto, reaisParaCentavos } from "@/lib/api/http/mapeador";
import type { OfertaApi, ProdutoApi } from "@/lib/api/http/esquemas";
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

const ofertaApi = {
  id: "offer_gpu_3070",
  product_id: "prod_gpu_3070",
  seller_id: "seller_1",
  sku: "SH-000032",
  seller: { id: "seller_1", name: "Oficina do PC", handle: "oficina-do-pc", logo: null },
  condition: { code: "muito-bom", label: "Muito bom" },
  prices: [{ amount: "1299.90", currency_code: "brl" }],
  in_stock: true,
  inventory_quantity: 1,
  created_at: "2026-12-10T12:00:00.000Z",
} satisfies OfertaApi;

test("mapeia oferta, produto e vendedor; converte reais em centavos uma vez", () => {
  const produto = mapearOfertaProduto(ofertaApi, produtoApi);
  expect(reaisParaCentavos("1299.90")).toBe(129_990);
  expect(produto.preco).toBe(129_990);
  expect(produto.precoNovo).toBe(249_990);
  expect(produto.vendedor).toMatchObject({ id: "seller_1", nome: "Oficina do PC", slug: "oficina-do-pc" });
  expect(produto.etiqueta[0]).toEqual({ rotulo: "Memória", valor: "8 GB" });
  expect(produto.status).toBe("disponivel");
});

test("mapeia reserva e não trata status indisponível como peça comprável", () => {
  const reservada = mapearOfertaProduto({ ...ofertaApi, metadata: { status: "reserved" } }, produtoApi);
  expect(reservada.status).toBe("reservado");
  expect(produtoEstaDisponivel(reservada.status)).toBe(false);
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
