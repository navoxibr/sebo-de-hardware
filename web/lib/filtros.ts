import { FACETAS_SPEC, ORDENACOES, POR_PAGINA } from "./config";
import type { CategoriaSlug, Condicao, FiltrosListagem, Ordenacao } from "./types";

export type ParamsBrutos = Record<string, string | string[] | undefined>;

const CONDICOES_VALIDAS: Condicao[] = ["impecavel", "muito-bom", "bom", "com-marcas"];
const ORDENS_VALIDAS = ORDENACOES.map(([v]) => v) as Ordenacao[];

const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const lista = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v.join(",") : (v ?? ""))
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
const reais = (v: string | undefined) => {
  const n = Number(v);
  return v && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined;
};

/** URL -> filtros. Qualquer valor inválido é ignorado (a URL é entrada do usuário). */
export function lerFiltros(params: ParamsBrutos, categoria?: CategoriaSlug): FiltrosListagem {
  const ordenar = um(params.ordenar) as Ordenacao | undefined;
  const mostrar = Math.min(Math.max(Number(um(params.mostrar)) || POR_PAGINA, POR_PAGINA), 240);
  const specs: Record<string, string[]> = {};
  if (categoria) {
    for (const chave of FACETAS_SPEC[categoria]) {
      const v = lista(params[`spec_${chave}`]);
      if (v.length) specs[chave] = v;
    }
  }
  return {
    categoria,
    busca: um(params.q)?.slice(0, 80) || undefined,
    condicoes: lista(params.condicao).filter((c): c is Condicao => CONDICOES_VALIDAS.includes(c as Condicao)),
    marcas: lista(params.marca),
    precoMin: reais(um(params.de)),
    precoMax: reais(um(params.ate)),
    apenasDisponiveis: um(params.disp) === "1",
    specs: Object.keys(specs).length ? specs : undefined,
    ordenar: ORDENS_VALIDAS.includes(ordenar as Ordenacao) ? ordenar : "destaque",
    pagina: 1,
    porPagina: mostrar,
  };
}

/** Filtros -> query string (só o que difere do padrão). */
export function montarQuery(f: FiltrosListagem): string {
  const q = new URLSearchParams();
  if (f.busca) q.set("q", f.busca);
  if (f.condicoes?.length) q.set("condicao", f.condicoes.join(","));
  if (f.marcas?.length) q.set("marca", f.marcas.join(","));
  if (f.precoMin !== undefined) q.set("de", String(f.precoMin / 100));
  if (f.precoMax !== undefined) q.set("ate", String(f.precoMax / 100));
  if (f.apenasDisponiveis) q.set("disp", "1");
  for (const [k, v] of Object.entries(f.specs ?? {})) if (v.length) q.set(`spec_${k}`, v.join(","));
  if (f.ordenar && f.ordenar !== "destaque") q.set("ordenar", f.ordenar);
  if (f.porPagina && f.porPagina > POR_PAGINA) q.set("mostrar", String(f.porPagina));
  return q.toString();
}

/** Quantos filtros estão ativos (sem contar busca e ordenação). */
export function contarAtivos(f: FiltrosListagem): number {
  return (
    (f.condicoes?.length ?? 0) +
    (f.marcas?.length ?? 0) +
    (f.precoMin !== undefined || f.precoMax !== undefined ? 1 : 0) +
    (f.apenasDisponiveis ? 1 : 0) +
    Object.values(f.specs ?? {}).reduce((n, v) => n + v.length, 0)
  );
}
