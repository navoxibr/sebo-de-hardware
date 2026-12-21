import { CATEGORIAS, FACETAS_SPEC } from "../config";
import { correspondeFaceta, valorFaceta } from "../gpu";
import { PRODUTOS } from "../mocks/catalogo";
import { REGRAS_MOCK } from "./regras";
import type { Condicao, FiltrosListagem, Produto, ResultadoListagem } from "../types";
import type { Repositorio } from "./repositorio";

const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const texto = (p: Produto) =>
  normalizar(`${p.marca} ${p.modelo} ${Object.values(p.especificacoes).join(" ")}`);

function economia(p: Produto) {
  return p.economiaPercentual;
}

function filtrar(base: Produto[], f: FiltrosListagem): Produto[] {
  const termos = f.busca ? normalizar(f.busca).split(/\s+/).filter(Boolean) : [];
  return base.filter((p) => {
    if (f.categoria && p.categoria !== f.categoria) return false;
    if (f.apenasDisponiveis && p.status !== "disponivel") return false;
    if (f.condicoes?.length && !f.condicoes.includes(p.condicao)) return false;
    if (f.marcas?.length && !f.marcas.includes(p.marca)) return false;
    if (f.specs) {
      for (const [chave, valores] of Object.entries(f.specs)) {
        if (!correspondeFaceta(p, chave, valores)) return false;
      }
    }
    if (f.precoMin !== undefined && p.precoPix < f.precoMin) return false;
    if (f.precoMax !== undefined && p.precoPix > f.precoMax) return false;
    if (termos.length) {
      const t = texto(p);
      if (!termos.every((x) => t.includes(x))) return false;
    }
    return true;
  });
}

function ordenar(lista: Produto[], modo: FiltrosListagem["ordenar"]) {
  const l = [...lista];
  switch (modo) {
    case "menor-preco":
      return l.sort((a, b) => a.preco - b.preco);
    case "maior-preco":
      return l.sort((a, b) => b.preco - a.preco);
    case "recentes":
      return l.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    case "maior-economia":
      return l.sort((a, b) => economia(b) - economia(a));
    default:
      // destaque: disponíveis primeiro, depois mais recentes
      return l.sort(
        (a, b) =>
          Number(b.status === "disponivel") - Number(a.status === "disponivel") ||
          b.criadoEm.localeCompare(a.criadoEm),
      );
  }
}

export const repositorioMock: Repositorio = {
  async regras() {
    return REGRAS_MOCK;
  },
  async categorias() {
    return CATEGORIAS;
  },

  async listar(filtros = {}) {
    const porPagina = filtros.porPagina ?? 24;
    const pagina = Math.max(1, filtros.pagina ?? 1);
    const filtrados = ordenar(filtrar(PRODUTOS, filtros), filtros.ordenar);

    const contar = <T extends string>(valores: T[]) => {
      const m = new Map<T, number>();
      for (const v of valores) m.set(v, (m.get(v) ?? 0) + 1);
      return [...m.entries()]
        .map(([valor, quantidade]) => ({ valor, quantidade }))
        .sort((a, b) => b.quantidade - a.quantidade || String(a.valor).localeCompare(String(b.valor), "pt-BR", { numeric: true }));
    };

    // Facetas ignoram o próprio filtro: assim o usuário vê o que ganharia ao marcar outra opção.
    const semMarcas = filtrar(PRODUTOS, { ...filtros, marcas: undefined });
    const semCondicoes = filtrar(PRODUTOS, { ...filtros, condicoes: undefined });
    const specs: ResultadoListagem["specs"] = {};
    if (filtros.categoria) {
      for (const chave of FACETAS_SPEC[filtros.categoria]) {
        const base = filtrar(PRODUTOS, { ...filtros, specs: { ...filtros.specs, [chave]: [] } });
        specs[chave] = contar(base.map((p) => valorFaceta(p, chave)).filter(Boolean));
      }
    }
    const pix = filtrados.map((produto) => produto.precoPix);

    return {
      itens: filtrados.slice((pagina - 1) * porPagina, pagina * porPagina),
      total: filtrados.length,
      pagina,
      porPagina,
      marcas: contar(semMarcas.map((p) => p.marca)),
      condicoes: contar<Condicao>(semCondicoes.map((p) => p.condicao)),
      specs,
      faixaPix: pix.length ? { min: Math.min(...pix), max: Math.max(...pix) } : null,
    };
  },

  async anunciosDoVendedor(vendedorId) {
    return PRODUTOS.filter((produto) =>
      produto.vendedor?.id === vendedorId && produto.status === "disponivel",
    );
  },

  async buscarPorSlug(slug) {
    return PRODUTOS.find((p) => p.slug === slug) ?? null;
  },

  async relacionados(produto, quantidade = 6) {
    return PRODUTOS.filter(
      (p) => p.categoria === produto.categoria && p.id !== produto.id && p.status === "disponivel",
    )
      .sort((a, b) => Math.abs(a.preco - produto.preco) - Math.abs(b.preco - produto.preco))
      .slice(0, quantidade);
  },

  async recentes(quantidade = 12) {
    return PRODUTOS.filter((p) => p.status === "disponivel")
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
      .slice(0, quantidade);
  },

  async sugestoesBusca(termo, quantidade = 6) {
    const t = normalizar(termo.trim());
    if (!t) return [];
    const nomes = new Set<string>();
    for (const p of PRODUTOS) {
      const nome = `${p.marca} ${p.modelo}`;
      if (normalizar(nome).includes(t)) nomes.add(nome);
      if (nomes.size >= quantidade) break;
    }
    return [...nomes];
  },
};
