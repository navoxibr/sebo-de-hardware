import { FACETAS_SPEC } from "@/lib/config";
import { precoPix } from "@/lib/preco";
import { produtoEstaDisponivel, type Condicao, type FiltrosListagem, type Produto, type ResultadoListagem } from "@/lib/types";

const normalizar = (texto: string) =>
  texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function textoProduto(produto: Produto) {
  return normalizar(`${produto.marca} ${produto.modelo} ${Object.values(produto.especificacoes).join(" ")}`);
}

function filtrar(produtos: Produto[], filtros: FiltrosListagem): Produto[] {
  const termos = filtros.busca ? normalizar(filtros.busca).split(/\s+/).filter(Boolean) : [];
  return produtos.filter((produto) => {
    if (filtros.categoria && produto.categoria !== filtros.categoria) return false;
    if (filtros.apenasDisponiveis && !produtoEstaDisponivel(produto.status)) return false;
    if (filtros.condicoes?.length && !filtros.condicoes.includes(produto.condicao)) return false;
    if (filtros.marcas?.length && !filtros.marcas.includes(produto.marca)) return false;
    if (filtros.specs && Object.entries(filtros.specs).some(([chave, valores]) =>
      valores.length > 0 && !valores.includes(produto.especificacoes[chave] ?? ""))) return false;
    const pix = precoPix(produto);
    if (filtros.precoMin !== undefined && pix < filtros.precoMin) return false;
    if (filtros.precoMax !== undefined && pix > filtros.precoMax) return false;
    return !termos.length || termos.every((termo) => textoProduto(produto).includes(termo));
  });
}

function ordenar(produtos: Produto[], modo: FiltrosListagem["ordenar"]): Produto[] {
  const resultado = [...produtos];
  switch (modo) {
    case "menor-preco": return resultado.sort((a, b) => a.preco - b.preco);
    case "maior-preco": return resultado.sort((a, b) => b.preco - a.preco);
    case "recentes": return resultado.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    case "maior-economia": return resultado.sort((a, b) =>
      (1 - precoPix(b) / Math.max(b.precoNovo, 1)) - (1 - precoPix(a) / Math.max(a.precoNovo, 1)));
    default:
      return resultado.sort((a, b) =>
        Number(produtoEstaDisponivel(b.status)) - Number(produtoEstaDisponivel(a.status)) ||
        b.criadoEm.localeCompare(a.criadoEm));
  }
}

function contar<T extends string>(valores: T[]) {
  const contagens = new Map<T, number>();
  for (const valor of valores) contagens.set(valor, (contagens.get(valor) ?? 0) + 1);
  return [...contagens.entries()]
    .map(([valor, quantidade]) => ({ valor, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade || String(a.valor).localeCompare(String(b.valor), "pt-BR", { numeric: true }));
}

/** Aplica no servidor os filtros e facetas que ainda não existem no endpoint do Back. */
export function criarResultadoListagem(produtos: Produto[], filtros: FiltrosListagem = {}): ResultadoListagem {
  const porPagina = Math.max(1, filtros.porPagina ?? 24);
  const pagina = Math.max(1, filtros.pagina ?? 1);
  const encontrados = ordenar(filtrar(produtos, filtros), filtros.ordenar);
  const semMarcas = filtrar(produtos, { ...filtros, marcas: undefined });
  const semCondicoes = filtrar(produtos, { ...filtros, condicoes: undefined });
  const specs: ResultadoListagem["specs"] = {};
  if (filtros.categoria) {
    for (const chave of FACETAS_SPEC[filtros.categoria]) {
      const base = filtrar(produtos, { ...filtros, specs: { ...filtros.specs, [chave]: [] } });
      specs[chave] = contar(base.map((produto) => produto.especificacoes[chave]).filter(Boolean));
    }
  }
  const precos = encontrados.map(precoPix);
  return {
    itens: encontrados.slice((pagina - 1) * porPagina, pagina * porPagina),
    total: encontrados.length,
    pagina,
    porPagina,
    marcas: contar(semMarcas.map((produto) => produto.marca)),
    condicoes: contar<Condicao>(semCondicoes.map((produto) => produto.condicao)),
    specs,
    faixaPix: precos.length ? { min: Math.min(...precos), max: Math.max(...precos) } : null,
  };
}
