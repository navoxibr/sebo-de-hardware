import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { criarResultadoListagem } from "@/lib/api/consulta";
import { produtoEstaDisponivel, type Categoria, type FiltrosListagem, type ModeloHardware, type Produto, type ResultadoListagem } from "@/lib/types";
import type { Repositorio } from "../repositorio";
import { consultarApi } from "./cliente";
import { mapearDadosModeloApi } from "./mapeador";
import { respostaProdutosApiSchema } from "./esquemas";
import {
  categoriaDoSebo,
  mapearProdutoSebo,
  mapearRegrasSebo,
  respostaCategoriasSeboSchema,
  respostaListagemSeboSchema,
  respostaRegrasSeboSchema,
  slugDoModelo,
} from "./sebo";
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

const POR_PAGINA_API = 60;

async function buscarPaginaUnidades(pagina: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag("offers");
  cacheTag("products");
  return consultarApi("store/sebo/produtos", { pagina, porPagina: POR_PAGINA_API }, respostaListagemSeboSchema);
}

async function buscarCategoriasApi() {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  return consultarApi("store/sebo/categorias", {}, respostaCategoriasSeboSchema);
}

async function buscarRegrasApi() {
  "use cache";
  cacheLife("minutes");
  cacheTag("storefront-rules");
  return consultarApi("store/sebo/regras", {}, respostaRegrasSeboSchema);
}

async function carregarRegras(): Promise<Regras> {
  return mapearRegrasSebo(await buscarRegrasApi());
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

async function carregarCatalogo(): Promise<Produto[]> {
  const [primeira, regras] = await Promise.all([buscarPaginaUnidades(1), carregarRegras()]);
  const paginas = Math.ceil(primeira.total / POR_PAGINA_API);
  const demais = await Promise.all(
    Array.from({ length: Math.max(0, paginas - 1) }, (_, indice) => buscarPaginaUnidades(indice + 2)),
  );
  const unidades = new Map([primeira, ...demais].flatMap((pagina) => pagina.itens).map((item) => [item.id, item]));
  return [...unidades.values()].flatMap((unidade) => mapearProdutoSebo(unidade, regras) ?? []);
}

async function unidadesDoModelo(handle: string): Promise<Produto[]> {
  const modelo = slugDoModelo(handle);
  return (await carregarCatalogo()).filter((produto) => produto.slug === modelo);
}

async function produtoPorHandle(handle: string): Promise<Produto | null> {
  const unidades = await unidadesDoModelo(handle);
  return unidades.sort(
    (a, b) => Number(produtoEstaDisponivel(b.status)) - Number(produtoEstaDisponivel(a.status)) || a.preco - b.preco,
  )[0] ?? null;
}

async function modeloPorHandle(handle: string): Promise<ModeloHardware | null> {
  const [resposta, unidades] = await Promise.all([buscarPaginaProdutos(0, handle), unidadesDoModelo(handle)]);
  const produto = resposta.products.find((item) => item.handle === handle);
  if (!produto) return null;
  return {
    ...mapearDadosModeloApi(produto),
    origem: "api",
    referencia: null,
    ofertas: unidades.filter((unidade) => produtoEstaDisponivel(unidade.status)),
  };
}

async function ofertaPorId(handle: string, ofertaId: string): Promise<Produto | null> {
  return (await unidadesDoModelo(handle)).find((unidade) => unidade.id === ofertaId) ?? null;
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
    const { categorias } = await buscarCategoriasApi();
    return categorias.flatMap(({ slug, nome }) => {
      const conhecida = categoriaDoSebo(slug);
      return conhecida ? [{ ...conhecida, nome }] : [];
    });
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
    return (await carregarCatalogo()).filter((produto) =>
      produto.vendedor?.id === sellerId && produtoEstaDisponivel(produto.status));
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
