import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CATEGORIAS } from "@/lib/config";
import { criarResultadoListagem } from "@/lib/api/consulta";
import { produtoEstaDisponivel, type Categoria, type FiltrosListagem, type ModeloHardware, type Produto, type ResultadoListagem } from "@/lib/types";
import type { Repositorio } from "../repositorio";
import { consultarApi } from "./cliente";
import { mapearDadosModeloApi, mapearOfertaProduto, mapearRegrasApi } from "./mapeador";
import {
  respostaCategoriasApiSchema,
  respostaOfertasApiSchema,
  respostaProdutosApiSchema,
  respostaRegrasApiSchema,
  type OfertaApi,
  type ProdutoApi,
} from "./esquemas";
import type { Regras } from "../regras";

const LIMITE_API = 50;
const CAMPOS_PRODUTO = [
  "id", "title", "subtitle", "handle", "status", "thumbnail", "images.url",
  "categories.id", "categories.name", "categories.handle",
  "variants.id", "variants.title", "variants.offer_id",
  "product_attribute_values.id", "product_attribute_values.name",
  "product_attribute_values.attribute.name", "product_attribute_values.attribute.handle",
  "scoped_attributes.id", "scoped_attributes.name", "scoped_attributes.handle", "scoped_attributes.values.name",
  "metadata", "created_at",
].join(",");
const CAMPOS_OFERTA = [
  "id", "product_id", "seller_id", "variant_id", "sku", "created_at",
  "condition.code", "condition.label", "seller.id", "seller.name", "seller.handle", "seller.logo",
  "product_variant.id", "product_variant.title", "product_variant.sku",
  "prices.id", "prices.amount", "prices.currency_code", "calculated_price", "metadata",
  "inventory_item_link.inventory_item.location_levels.stocked_quantity",
  "inventory_item_link.inventory_item.location_levels.reserved_quantity",
].join(",");

async function buscarPaginaProdutos(offset: number, handle?: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  if (handle) cacheTag(`product-${handle.slice(0, 120)}`);
  return consultarApi("store/products", {
    fields: CAMPOS_PRODUTO,
    limit: LIMITE_API,
    offset,
    ...(handle ? { handle } : {}),
  }, respostaProdutosApiSchema);
}

async function buscarPaginaOfertas(offset: number, productId?: string, sellerId?: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("offers");
  cacheTag("products");
  if (productId) cacheTag(`product-offers-${productId.slice(0, 120)}`);
  if (sellerId) cacheTag(`seller-offers-${sellerId.slice(0, 120)}`);
  const temCanal = !!process.env.SEBO_API_SALES_CHANNEL_ID?.trim();
  const campos = temCanal ? `${CAMPOS_OFERTA},in_stock,inventory_quantity` : CAMPOS_OFERTA;
  const resposta = await consultarApi("store/offers", {
    fields: campos,
    limit: LIMITE_API,
    offset,
    ...(productId ? { product_id: productId } : {}),
    ...(sellerId ? { seller_id: sellerId } : {}),
    ...(temCanal ? { sales_channel_id: process.env.SEBO_API_SALES_CHANNEL_ID!.trim() } : {}),
  }, respostaOfertasApiSchema);
  for (const oferta of resposta.offers) cacheTag(`offer-${oferta.id.slice(0, 120)}`);
  return resposta;
}

async function buscarProdutosPorIds(ids: string[]) {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  if (ids.length === 0) return { products: [], count: 0 };
  return consultarApi("store/products", {
    id: ids.join(","),
    fields: CAMPOS_PRODUTO,
    limit: ids.length,
    offset: 0,
  }, respostaProdutosApiSchema);
}

async function produtosPorLotes(ids: string[]) {
  const lotes = Array.from({ length: Math.ceil(ids.length / 50) }, (_, indice) => ids.slice(indice * 50, (indice + 1) * 50));
  const respostas = await Promise.all(lotes.map(buscarProdutosPorIds));
  return respostas.flatMap((resposta) => resposta.products);
}

async function buscarCategoriasApi() {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  return consultarApi("store/product-categories", {
    fields: "id,name,handle,rank",
    limit: 100,
    offset: 0,
  }, respostaCategoriasApiSchema);
}

async function buscarRegrasApi() {
  "use cache";
  cacheLife("minutes");
  cacheTag("storefront-rules");
  return consultarApi("store/marketplace-rules", {}, respostaRegrasApiSchema);
}

async function carregarRegras(): Promise<Regras> {
  return mapearRegrasApi(await buscarRegrasApi());
}

async function todasPaginas<T>(
  primeira: { items: T[]; count: number },
  carregar: (offset: number) => Promise<{ items: T[]; count: number }>,
): Promise<T[]> {
  const offsets = Array.from(
    { length: Math.max(0, Math.ceil(primeira.count / LIMITE_API) - 1) },
    (_, indice) => (indice + 1) * LIMITE_API,
  );
  const restantes = await Promise.all(offsets.map(carregar));
  return [primeira.items, ...restantes.map((pagina) => pagina.items)].flat().slice(0, primeira.count);
}

async function carregarCatalogo() {
  const [paginaProdutos, paginaOfertas, regras] = await Promise.all([
    buscarPaginaProdutos(0),
    buscarPaginaOfertas(0),
    carregarRegras(),
  ]);
  const [produtos, ofertas] = await Promise.all([
    todasPaginas({ items: paginaProdutos.products, count: paginaProdutos.count }, async (offset) => {
      const pagina = await buscarPaginaProdutos(offset);
      return { items: pagina.products, count: pagina.count };
    }),
    todasPaginas({ items: paginaOfertas.offers, count: paginaOfertas.count }, async (offset) => {
      const pagina = await buscarPaginaOfertas(offset);
      return { items: pagina.offers, count: pagina.count };
    }),
  ]);
  const produtosPorId = new Map(produtos.map((produto) => [produto.id, produto]));
  const mapeados: Produto[] = [];
  for (const oferta of ofertas) {
    const produto = produtosPorId.get(oferta.product_id);
    if (!produto) continue;
    mapeados.push(mapearOfertaProduto(oferta, produto, regras));
  }
  return mapeados;
}

async function carregarProdutoPorHandle(handle: string) {
  const [resposta, regras] = await Promise.all([buscarPaginaProdutos(0, handle), carregarRegras()]);
  const produto = resposta.products.find((item) => item.handle === handle);
  if (!produto) return null;
  const primeira = await buscarPaginaOfertas(0, produto.id);
  const ofertas = await todasPaginas({ items: primeira.offers, count: primeira.count }, async (offset) => {
    const pagina = await buscarPaginaOfertas(offset, produto.id);
    return { items: pagina.offers, count: pagina.count };
  });
  return {
    dadosModelo: mapearDadosModeloApi(produto),
    ofertas: ofertas.map((oferta) => mapearOfertaProduto(oferta, produto, regras)),
  };
}

async function produtoPorHandle(handle: string): Promise<Produto | null> {
  const carregado = await carregarProdutoPorHandle(handle);
  if (!carregado) return null;
  return carregado.ofertas.sort(
    (a, b) => Number(produtoEstaDisponivel(b.status)) - Number(produtoEstaDisponivel(a.status)) || a.preco - b.preco,
  )[0] ?? null;
}

async function modeloPorHandle(handle: string): Promise<ModeloHardware | null> {
  const carregado = await carregarProdutoPorHandle(handle);
  if (!carregado) return null;
  return {
    ...carregado.dadosModelo,
    origem: "api",
    referencia: null,
    ofertas: carregado.ofertas.filter((oferta) => produtoEstaDisponivel(oferta.status)),
  };
}

async function ofertaPorId(handle: string, ofertaId: string): Promise<Produto | null> {
  const carregado = await carregarProdutoPorHandle(handle);
  return carregado?.ofertas.find((oferta) => oferta.id === ofertaId) ?? null;
}

function consolidarOfertas(produtos: Produto[]): Produto[] {
  const porHandle = new Map<string, Produto[]>();
  for (const produto of produtos) {
    const itens = porHandle.get(produto.slug) ?? [];
    itens.push(produto);
    porHandle.set(produto.slug, itens);
  }
  return [...porHandle.values()].map((itens) =>
    itens.sort((a, b) => Number(produtoEstaDisponivel(b.status)) - Number(produtoEstaDisponivel(a.status)) || a.preco - b.preco)[0],
  );
}

export const repositorioHttp: Repositorio = {
  regras: carregarRegras,
  async categorias(): Promise<Categoria[]> {
    const resposta = await buscarCategoriasApi();
    const categorias: Categoria[] = [];
    for (const remota of resposta.product_categories) {
      const conhecida = CATEGORIAS.find((item) => item.slug === remota.handle);
      if (conhecida) categorias.push({ ...conhecida, nome: remota.name ?? conhecida.nome });
    }
    return categorias;
  },

  async listar(filtros: FiltrosListagem = {}): Promise<ResultadoListagem> {
    return criarResultadoListagem(consolidarOfertas(await carregarCatalogo()), filtros);
  },

  buscarModeloPorSlug: modeloPorHandle,
  async buscarModelos(termo = "") {
    const primeira = await buscarPaginaProdutos(0);
    const produtos = await todasPaginas({ items: primeira.products, count: primeira.count }, async (offset) => {
      const pagina = await buscarPaginaProdutos(offset);
      return { items: pagina.products, count: pagina.count };
    });
    const busca = termo.trim().toLocaleLowerCase("pt-BR");
    return produtos.map((produto) => ({ ...mapearDadosModeloApi(produto), origem: "api" as const, referencia: null, ofertas: [] }))
      .filter((modelo) => !busca || `${modelo.marca} ${modelo.modelo}`.toLocaleLowerCase("pt-BR").includes(busca))
      .slice(0, 20);
  },
  async anunciosDoVendedor(sellerId: string): Promise<Produto[]> {
    const primeira = await buscarPaginaOfertas(0, undefined, sellerId);
    const ofertas = await todasPaginas({ items: primeira.offers, count: primeira.count }, async (offset) => {
      const pagina = await buscarPaginaOfertas(offset, undefined, sellerId);
      return { items: pagina.offers, count: pagina.count };
    });
    const ids = [...new Set(ofertas.map((oferta) => oferta.product_id))];
    const produtos = await produtosPorLotes(ids);
    const produtosPorId = new Map(produtos.map((produto) => [produto.id, produto]));
    const regras = await carregarRegras();
    return ofertas.flatMap((oferta) => {
      const produto = produtosPorId.get(oferta.product_id);
      if (!produto) return [];
      const mapeado = mapearOfertaProduto(oferta, produto, regras);
      return mapeado.status === "disponivel" ? [mapeado] : [];
    });
  },


  buscarPorSlug: produtoPorHandle,
  buscarOfertaPorId: ofertaPorId,

  async relacionados(produto, quantidade = 6): Promise<Produto[]> {
    const resultado = await this.listar({ categoria: produto.categoria, apenasDisponiveis: true, porPagina: 500 });
    return resultado.itens.filter((item) => item.id !== produto.id && item.slug !== produto.slug).slice(0, quantidade);
  },

  async recentes(quantidade = 12): Promise<Produto[]> {
    const resultado = await this.listar({ apenasDisponiveis: true, ordenar: "recentes", porPagina: 500 });
    return resultado.itens.slice(0, quantidade);
  },

  async sugestoesBusca(termo, quantidade = 6): Promise<string[]> {
    const busca = termo.trim().toLocaleLowerCase("pt-BR");
    if (!busca) return [];
    const resultado = await this.listar({ busca, porPagina: 500 });
    return [...new Set(resultado.itens.map((produto) => `${produto.marca} ${produto.modelo}`))].slice(0, quantidade);
  },
};

export type { OfertaApi, ProdutoApi };
