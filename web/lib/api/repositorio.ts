import type {
  Categoria,
  FiltrosListagem,
  Produto,
  ResultadoListagem,
} from "../types";

/**
 * Contrato único de dados do front. A implementação mock fica em ./mock.ts;
 * para usar backend real, implemente esta interface e troque em ./index.ts.
 */
export interface Repositorio {
  categorias(): Promise<Categoria[]>;
  listar(filtros?: FiltrosListagem): Promise<ResultadoListagem>;
  buscarPorSlug(slug: string): Promise<Produto | null>;
  /** Peças parecidas ou compatíveis (mesma categoria, preço próximo). */
  relacionados(produto: Produto, quantidade?: number): Promise<Produto[]>;
  recentes(quantidade?: number): Promise<Produto[]>;
  sugestoesBusca(termo: string, quantidade?: number): Promise<string[]>;
}
