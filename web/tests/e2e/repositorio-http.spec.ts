import { expect, test } from "@playwright/test";
import { POST as denunciar } from "@/app/api/anuncios/denuncia/route";
import { POST as revalidar } from "@/app/api/revalidate/route";
import { mapearDadosModeloApi, mapearOfertaProduto, mapearRegrasApi, reaisParaCentavos } from "@/lib/api/http/mapeador";
import { respostaRegrasApiSchema, type OfertaApi, type ProdutoApi } from "@/lib/api/http/esquemas";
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
  seller: {
    id: "seller_1",
    name: "Oficina do PC",
    handle: "oficina-do-pc",
    logo: null,
    public_profile: {
      nickname: "Oficina",
      city: "Recife",
      state: "pe",
      person_type: "pf",
      account_created_at: "2022-04-11T12:00:00.000Z",
      email: "privado-no-perfil@example.test",
      cpf: "52998224725",
      address: { street: "Rua Privada, 123" },
    },
    email: "privado@example.test",
    cpf: "52998224725",
    address: { city: "Recife", street: "Rua Privada, 123" },
  },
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
  expect(produto.precoPix).toBe(117_000);
  expect(produto.economiaPercentual).toBe(53);
  expect(produto.parcelas).toHaveLength(12);
  expect(produto.parcelas.at(-1)).toEqual({ quantidade: 12, valor: 10_833, taxaJuros: 0 });
  expect(produto.vendedor).toMatchObject({
    id: "seller_1",
    nome: "Oficina do PC",
    apelido: "Oficina",
    identificador: "oficina-do-pc",
    slug: "oficina-do-pc",
    cidade: "Recife",
    uf: "PE",
    tipoPessoa: "pf",
    criadoEm: "2022-04-11T12:00:00.000Z",
  });
  expect(JSON.stringify(produto.vendedor)).not.toMatch(/email|cpf|address|Rua Privada/i);
  expect(produto.etiqueta[0]).toEqual({ rotulo: "Memória", valor: "8 GB" });
  expect(produto.status).toBe("disponivel");
});

test("mapeia selo e faixa de referência apenas quando os metadados explícitos são válidos", () => {
  const documentado = mapearOfertaProduto(
    { ...ofertaApi, metadata: { selo_anuncio: "documentado" } },
    {
      ...produtoApi,
      metadata: {
        ...produtoApi.metadata,
        faixa_referencia: {
          minimo_centavos: 110_000,
          maximo_centavos: 150_000,
          atualizada_em: "2026-10-01T12:00:00.000Z",
        },
      },
    },
  );
  expect(documentado.seloAnuncio).toBe("documentado");
  expect(documentado.faixaReferencia).toEqual({
    minimo: 110_000,
    maximo: 150_000,
    atualizadaEm: "2026-10-01T12:00:00.000Z",
  });

  const semEvidencia = mapearOfertaProduto(
    { ...ofertaApi, metadata: { selo_anuncio: "verificado" } },
    {
      ...produtoApi,
      metadata: {
        ...produtoApi.metadata,
        faixa_referencia: { minimo_centavos: 150_000, maximo_centavos: 110_000 },
      },
    },
  );
  expect(semEvidencia.seloAnuncio).toBeUndefined();
  expect(semEvidencia.faixaReferencia).toBeUndefined();
});

test("mapeia detalhes e requisitos de GPU por allowlist e remove texto com dado pessoal", () => {
  const produtoComCompatibilidade: ProdutoApi = {
    ...produtoApi,
    metadata: {
      ...produtoApi.metadata,
      compatibilidade_gpu: {
        potencia_minima_fonte_w: 550,
        conectores_requeridos: ["8 pinos"],
        comprimento_mm: 242,
      },
    },
  };
  const ofertaComDetalhes: OfertaApi = {
    ...ofertaApi,
    metadata: {
      aceita_proposta: false,
      detalhes_anuncio: {
        defeitos: ["Marcas no backplate", "Contato vendedor@exemplo.test"],
        reparos: ["Troca de ventoinha"],
        acessorios: ["Caixa original"],
        nota_fiscal: "sim",
        garantia: "não deve ser exposta",
      },
    },
  };

  const modelo = mapearDadosModeloApi(produtoComCompatibilidade);
  const anuncio = mapearOfertaProduto(ofertaComDetalhes, produtoComCompatibilidade);
  expect(modelo.compatibilidadeGpu).toEqual({
    potenciaMinimaFonteW: 550,
    conectoresRequeridos: ["8 pinos"],
    comprimentoMm: 242,
  });
  expect(anuncio.detalhesAnuncio).toEqual({
    defeitos: ["Marcas no backplate"],
    reparos: ["Troca de ventoinha"],
    acessorios: ["Caixa original"],
    notaFiscal: "sim",
  });
  expect(anuncio.aceitaProposta).toBe(false);
  expect(JSON.stringify(anuncio)).not.toMatch(/vendedor@exemplo\.test|garantia/i);
});

test("valida e mapeia regras de preço, pagamentos e prazos da API", () => {
  const resposta = respostaRegrasApiSchema.parse({
    rules: {
      pix_discount_rate: 0.1,
      installments: [{ count: 12, interest_rate: 0.08 }, { count: 1, interest_rate: 0 }],
      payment_methods: ["pix", "cartao"],
      pix_expiration_hours: 2,
      boleto_due_days: 3,
      receiving_dispute_window_days: 7,
    },
  });
  expect(mapearRegrasApi(resposta)).toEqual({
    descontoPix: 0.1,
    parcelas: [{ quantidade: 1, taxaJuros: 0 }, { quantidade: 12, taxaJuros: 0.08 }],
    meiosPagamento: ["pix", "cartao"],
    expiracaoPixHoras: 2,
    vencimentoBoletoDiasUteis: 3,
    prazoContestacaoDias: 7,
  });
  expect(respostaRegrasApiSchema.safeParse({ rules: {} }).success).toBe(false);
});

test("mapeia reserva e não trata status indisponível como peça comprável", () => {
  const reservada = mapearOfertaProduto({ ...ofertaApi, metadata: { status: "reserved" } }, produtoApi);
  expect(reservada.status).toBe("reservado");
  expect(produtoEstaDisponivel(reservada.status)).toBe(false);
});

test("denúncia confirma apenas a simulação e responde indisponível no modo HTTP", async () => {
  const modoOriginal = process.env.SEBO_API_MODO;
  const request = () => new Request("http://localhost/api/anuncios/denuncia", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ anuncioId: "offer_1", motivo: "outro", descricao: "Teste" }),
  });
  try {
    process.env.SEBO_API_MODO = "mock";
    const mock = await denunciar(request());
    expect(mock.status).toBe(202);
    await expect(mock.json()).resolves.toEqual({ estado: "demonstracao", persistida: false });

    process.env.SEBO_API_MODO = "http";
    const http = await denunciar(request());
    expect(http.status).toBe(503);
    await expect(http.json()).resolves.toEqual({ erro: "O envio de denúncias ainda não está disponível." });
  } finally {
    if (modoOriginal === undefined) delete process.env.SEBO_API_MODO;
    else process.env.SEBO_API_MODO = modoOriginal;
  }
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
