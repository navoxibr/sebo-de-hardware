import { CATEGORIAS, FACETAS_SPEC } from "../config";
import { correspondeFaceta, valorFaceta } from "../gpu";
import { PRODUTOS } from "../mocks/catalogo";
import { precificarProduto } from "./precificar";
import { REGRAS_MOCK } from "./regras";
import type { Condicao, FiltrosListagem, ModeloHardware, Produto, ReferenciaModelo, ResultadoListagem } from "../types";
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

const MODELO_DEMONSTRACAO_SLUG = "nvidia-geforce-rtx-3060-12gb-0007";
const referenciaDemonstracao: ReferenciaModelo = {
  origem: "demonstracao" as const,
  minimoAmostras: 5,
  condicoes: [
    { condicao: "impecavel", amostras: 6, inicio: "2026-07", fim: "2026-12", minimo: 1_550_00, maximo: 1_720_00 },
    { condicao: "muito-bom", amostras: 9, inicio: "2026-07", fim: "2026-12", minimo: 1_400_00, maximo: 1_540_00 },
    { condicao: "bom", amostras: 11, inicio: "2026-07", fim: "2026-12", minimo: 1_250_00, maximo: 1_390_00 },
    { condicao: "com-marcas", amostras: 3, inicio: "2026-07", fim: "2026-12", minimo: null, maximo: null },
  ],
  historico: [
    { mes: "2026-07", valorMedio: 1_512_00, amostras: 8 },
    { mes: "2026-08", valorMedio: 1_498_00, amostras: 9 },
    { mes: "2026-09", valorMedio: 1_485_00, amostras: 7 },
    { mes: "2026-10", valorMedio: 1_462_00, amostras: 11 },
    { mes: "2026-11", valorMedio: 1_449_00, amostras: 12 },
    { mes: "2026-12", valorMedio: 1_438_00, amostras: 10 },
  ],
};

const ofertasDemo = [
  { sufixo: "com-marcas", condicao: "com-marcas", precoPix: 1_190_00, seloAnuncio: "declarado", data: "2026-12-17" },
  { sufixo: "bom", condicao: "bom", precoPix: 1_390_00, seloAnuncio: "documentado", data: "2026-12-16" },
  { sufixo: "muito-bom", condicao: "muito-bom", precoPix: 1_490_00, seloAnuncio: "declarado", data: "2026-12-15" },
  { sufixo: "impecavel", condicao: "impecavel", precoPix: 1_670_00, seloAnuncio: "documentado", data: "2026-12-14" },
] as const;

function ofertasDoModelo(base: Produto): Produto[] {
  if (base.slug !== MODELO_DEMONSTRACAO_SLUG) {
    return base.status === "disponivel" ? [base] : [];
  }

  return ofertasDemo.map((oferta) => {
    const preco = Math.round(oferta.precoPix / (1 - REGRAS_MOCK.descontoPix));
    return {
      ...base,
      id: `${base.id}-demo-${oferta.sufixo}`,
      condicao: oferta.condicao,
      status: "disponivel",
      seloAnuncio: oferta.seloAnuncio,
      preco,
      ...precificarProduto(preco, base.precoNovo, REGRAS_MOCK),
      ficha: { ...base.ficha, lote: `DEMO-${oferta.sufixo.toUpperCase()}` },
      criadoEm: `${oferta.data}T12:00:00.000Z`,
    };
  });
}

function modeloPorSlug(slug: string): ModeloHardware | null {
  const base = PRODUTOS.find((produto) => produto.slug === slug);
  if (!base) return null;
  return {
    id: base.id,
    slug: base.slug,
    categoria: base.categoria,
    marca: base.marca,
    modelo: base.modelo,
    especificacoes: base.especificacoes,
    imagens: base.imagens,
    fotosIlustrativas: base.fotosIlustrativas,
    origem: "demonstracao",
    referencia: base.slug === MODELO_DEMONSTRACAO_SLUG ? referenciaDemonstracao : null,
    compatibilidadeGpu: base.slug === MODELO_DEMONSTRACAO_SLUG
      ? {
          potenciaMinimaFonteW: 550,
          conectoresRequeridos: ["8 pinos"],
          comprimentoMm: 242,
        }
      : null,
    ofertas: ofertasDoModelo(base),
  };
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

  async buscarModeloPorSlug(slug) {
    return modeloPorSlug(slug);
  },

  async anunciosDoVendedor(vendedorId) {
    return PRODUTOS.filter((produto) =>
      produto.vendedor?.id === vendedorId && produto.status === "disponivel",
    );
  },

  async buscarModelos(termo = "") {
    const busca = normalizar(termo.trim());
    return [...new Set(PRODUTOS.map((produto) => produto.slug))]
      .map((slug) => modeloPorSlug(slug))
      .filter((modelo): modelo is ModeloHardware => !!modelo)
      .filter((modelo) => !busca || normalizar(`${modelo.marca} ${modelo.modelo}`).includes(busca))
      .slice(0, 20);
  },

  async buscarPorSlug(slug) {
    return PRODUTOS.find((p) => p.slug === slug) ?? null;
  },

  async buscarOfertaPorId(slug, ofertaId) {
    const base = PRODUTOS.find((produto) => produto.slug === slug);
    if (!base) return null;
    if (base.id === ofertaId) return base;
    return modeloPorSlug(slug)?.ofertas.find((oferta) => oferta.id === ofertaId) ?? null;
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
