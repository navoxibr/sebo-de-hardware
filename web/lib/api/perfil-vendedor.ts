import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { api, apiModo } from "@/lib/api";
import { consultarApi } from "@/lib/api/http/cliente";
import { mapearAvaliacaoSegura, mapearVendedorSeguro, type AvaliacaoPublica, type PaginaAvaliacoes, type PerfilPublicoVendedor, type ResumoReputacao } from "@/lib/api/vendedor-publico";
import { ErroApi } from "@/lib/api/http/erro";

const AVALIACOES_POR_PAGINA = 5;
const sellerMetadataSchema = z.record(z.string(), z.unknown()).nullable().optional();
const sellerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  handle: z.string().min(1),
  created_at: z.string().optional(),
  metadata: sellerMetadataSchema,
});
const sellersResponseSchema = z.object({
  sellers: z.array(sellerSchema),
  count: z.number().int().nonnegative(),
});
const reviewSchema = z.object({
  id: z.string().min(1),
  display_id: z.number().int().optional(),
  rating: z.number().int().min(1).max(5),
  customer_note: z.string().nullable().optional(),
  seller_note: z.string().nullable().optional(),
  customer: z.object({ first_name: z.string().nullable().optional() }).nullable().optional(),
  created_at: z.string().optional(),
});
const reviewsResponseSchema = z.object({
  reviews: z.array(reviewSchema),
  count: z.number().int().nonnegative(),
  offset: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
});

type SeedReview = Omit<AvaliacaoPublica, "id">;
type SeedPerfil = {
  id: string;
  handle: string;
  nome: string;
  cidade: string;
  uf: string;
  membroDesde: string;
  vendasConcluidas: number;
  vendedor: SeedReview[];
  comprador: SeedReview[];
  pedidoElegivel?: { id: string; numero: string; produto: string };
};

const comentariosNanda = [
  "Placa em ótimo estado e bem embalada. Recomendo!",
  "Funcionou direitinho no meu PC. Respondeu rápido às dúvidas.",
  "Produto conforme o anúncio, envio rápido.",
  "Negociação tranquila e peça funcionando como descrito.",
  "Tudo certo com a compra. A ficha ajudou bastante.",
  "Boa comunicação e embalagem caprichada.",
  "A placa chegou bem protegida e sem surpresa.",
  "Peça em bom estado, exatamente como nas fotos.",
  "Respondeu minhas perguntas antes da compra.",
  "Entrega rápida e produto funcionando.",
  "Demorou um pouco no envio, mas resolveu tudo.",
  "A compra foi simples e a placa está funcionando bem.",
];

const reviewsNanda: SeedReview[] = comentariosNanda.map((comentario, indice) => ({
  nota: indice >= 10 ? 4 : 5,
  autor: ["Caio", "Lívia", "Marcos", "Rui", "Bia", "Igor"][indice % 6],
  comentario,
  criadaEm: new Date(Date.UTC(2024, 2 - indice, 12)).toISOString(),
}));

const mockPerfis: Record<string, SeedPerfil> = {
  "nanda.garimpa": {
    id: "vendedor-mock-01",
    handle: "nanda.garimpa",
    nome: "Nanda Garimpa",
    cidade: "Recife",
    uf: "PE",
    membroDesde: "2022-04-11T12:00:00.000Z",
    vendasConcluidas: 18,
    vendedor: reviewsNanda,
    comprador: [],
    pedidoElegivel: { id: "pedido-mock-193", numero: "SH-193", produto: "GeForce RTX 3060 12GB" },
  },
  "rafa.monta": {
    id: "vendedor-mock-02",
    handle: "rafa.monta",
    nome: "Rafa Monta",
    cidade: "Campinas",
    uf: "SP",
    membroDesde: "2023-09-02T12:00:00.000Z",
    vendasConcluidas: 0,
    vendedor: [],
    comprador: [
      { nota: 5, autor: "Léo", comentario: "Pagamento confirmado e comunicação clara.", criadaEm: "2025-11-17T12:00:00.000Z" },
      { nota: 5, autor: "Marta", comentario: "Comprador cuidadoso e pontual.", criadaEm: "2025-08-08T12:00:00.000Z" },
    ],
  },
  "jo.garimpo": {
    id: "vendedor-mock-03",
    handle: "jo.garimpo",
    nome: "Jô Garimpo",
    cidade: "Salvador",
    uf: "BA",
    membroDesde: "2021-11-18T12:00:00.000Z",
    vendasConcluidas: 7,
    vendedor: [
      { nota: 5, autor: "Davi", comentario: "Peça funcionando e entrega bem embalada.", criadaEm: "2025-09-01T12:00:00.000Z" },
      { nota: 4, autor: "Ana", comentario: "Tudo conforme o anúncio.", criadaEm: "2025-04-20T12:00:00.000Z" },
    ],
    comprador: [
      { nota: 5, autor: "Rafael", comentario: "Pagamento confirmado no prazo.", criadaEm: "2025-03-10T12:00:00.000Z" },
    ],
  },
};

function resumir(avaliacoes: SeedReview[]): ResumoReputacao {
  if (!avaliacoes.length) return { estado: "sem-avaliacoes", media: null, total: 0 };
  const media = avaliacoes.reduce((total, avaliacao) => total + avaliacao.nota, 0) / avaliacoes.length;
  return { estado: "com-avaliacoes", media: Math.round(media * 10) / 10, total: avaliacoes.length };
}

function paginarMock(avaliacoes: SeedReview[], paginaPedida: number): PaginaAvaliacoes {
  const totalPaginas = Math.max(1, Math.ceil(avaliacoes.length / AVALIACOES_POR_PAGINA));
  const pagina = Math.min(Math.max(1, paginaPedida), totalPaginas);
  const inicio = (pagina - 1) * AVALIACOES_POR_PAGINA;
  return {
    estado: "disponivel",
    itens: avaliacoes.slice(inicio, inicio + AVALIACOES_POR_PAGINA).map((item, indice) => ({
      ...item,
      id: `${pagina}-${inicio + indice + 1}`,
    })),
    pagina,
    totalPaginas,
    total: avaliacoes.length,
  };
}

async function perfilMock(handle: string, pagina: number): Promise<PerfilPublicoVendedor | null> {
  if (handle === "vendedor-suspenso") {
    return {
      estado: "suspenso",
      id: "vendedor-mock-suspenso",
      nome: "Perfil indisponível",
      identificador: handle,
      vendasConcluidas: null,
      reputacaoVendedor: { estado: "indisponivel", media: null, total: null },
      reputacaoComprador: { estado: "indisponivel", media: null, total: null },
      anuncios: [],
      avaliacoesVendedor: { estado: "indisponivel", itens: [], pagina: 1, totalPaginas: 1, total: null },
      avaliacoesComprador: { estado: "indisponivel", itens: [], pagina: 1, totalPaginas: 1, total: null },
    };
  }

  const seed = mockPerfis[handle];
  if (!seed) return null;
  const [avaliacoes, anuncios] = await Promise.all([
    Promise.resolve({ vendedor: paginarMock(seed.vendedor, pagina), comprador: paginarMock(seed.comprador, pagina) }),
    api.anunciosDoVendedor(seed.id),
  ]);
  return {
    estado: "ativo",
    id: seed.id,
    nome: seed.nome,
    identificador: seed.handle,
    cidade: seed.cidade,
    uf: seed.uf,
    membroDesde: seed.membroDesde,
    vendasConcluidas: seed.vendasConcluidas,
    reputacaoVendedor: resumir(seed.vendedor),
    reputacaoComprador: resumir(seed.comprador),
    anuncios,
    avaliacoesVendedor: avaliacoes.vendedor,
    avaliacoesComprador: avaliacoes.comprador,
    ...(seed.pedidoElegivel ? { pedidoElegivel: seed.pedidoElegivel } : {}),
  };
}

async function vendedorPorHandle(handle: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("sellers");
  return consultarApi("store/sellers", {
    handle,
    limit: 1,
    offset: 0,
    fields: "id,name,handle,+created_at",
  }, sellersResponseSchema);
}

async function reviewsDoVendedor(id: string, pagina: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`seller-reviews-${id.slice(0, 120)}`);
  return consultarApi(`store/sellers/${encodeURIComponent(id)}/reviews`, {
    limit: AVALIACOES_POR_PAGINA,
    offset: (pagina - 1) * AVALIACOES_POR_PAGINA,
    order: "-created_at",
    fields: "id,display_id,rating,customer_note,seller_note,customer.first_name,created_at",
  }, reviewsResponseSchema);
}

async function perfilHttp(handle: string, paginaPedida: number): Promise<PerfilPublicoVendedor | null> {
  const resposta = await vendedorPorHandle(handle);
  const seller = resposta.sellers.find((item) => item.handle.toLowerCase() === handle);
  if (!seller) return null;
  const resumo = mapearVendedorSeguro(seller);
  if (!resumo) throw new ErroApi("O perfil público do vendedor veio em formato inesperado.", "resposta-invalida");

  const [anuncios, primeiraPagina] = await Promise.all([
    api.anunciosDoVendedor(resumo.id),
    reviewsDoVendedor(resumo.id, paginaPedida),
  ]);
  const totalPaginas = Math.max(1, Math.ceil(primeiraPagina.count / AVALIACOES_POR_PAGINA));
  const pagina = Math.min(paginaPedida, totalPaginas);
  const reviews = pagina === paginaPedida ? primeiraPagina : await reviewsDoVendedor(resumo.id, pagina);
  const estadoReputacao = reviews.count === 0 ? "sem-avaliacoes" : "indisponivel";

  return {
    estado: "ativo",
    ...resumo,
    vendasConcluidas: null,
    reputacaoVendedor: { estado: estadoReputacao, media: null, total: reviews.count },
    reputacaoComprador: { estado: "indisponivel", media: null, total: null },
    anuncios,
    avaliacoesVendedor: {
      estado: "disponivel",
      itens: reviews.reviews.flatMap((review) => {
        const mapeado = mapearAvaliacaoSegura(review);
        return mapeado ? [mapeado] : [];
      }),
      pagina,
      totalPaginas,
      total: reviews.count,
    },
    avaliacoesComprador: {
      estado: "indisponivel",
      itens: [],
      pagina: 1,
      totalPaginas: 1,
      total: null,
    },
  };
}

export async function buscarPerfilPublicoVendedor(apelido: string, pagina = 1) {
  let handle: string;
  try {
    handle = decodeURIComponent(apelido).trim().replace(/^@/, "").toLowerCase();
  } catch {
    return null;
  }
  if (!/^[a-z0-9][a-z0-9._-]{0,79}$/.test(handle)) return null;
  const paginaSegura = Number.isInteger(pagina) ? Math.min(200, Math.max(1, pagina)) : 1;
  return apiModo === "mock"
    ? perfilMock(handle, paginaSegura)
    : perfilHttp(handle, paginaSegura);
}
