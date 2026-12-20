import type {
  Categoria,
  FiltrosListagem,
  ModeloHardware,
  Produto,
  ResultadoListagem,
} from "../types";
import type { Regras } from "./regras";

/**
 * Contrato único de dados do front. A implementação mock fica em ./mock.ts;
 * para usar backend real, implemente esta interface e troque em ./index.ts.
 */
export interface Repositorio {
  regras(): Promise<Regras>;
  categorias(): Promise<Categoria[]>;
  listar(filtros?: FiltrosListagem): Promise<ResultadoListagem>;
  buscarModeloPorSlug(slug: string): Promise<ModeloHardware | null>;
  /** Anúncios ativos de um vendedor, sem consolidar ofertas de outras contas. */
  anunciosDoVendedor(vendedorId: string): Promise<Produto[]>;
  buscarModelos(termo?: string): Promise<ModeloHardware[]>;
  buscarPorSlug(slug: string): Promise<Produto | null>;
  buscarOfertaPorId(slug: string, ofertaId: string): Promise<Produto | null>;
  /** Peças parecidas ou compatíveis (mesma categoria, preço próximo). */
  relacionados(produto: Produto, quantidade?: number): Promise<Produto[]>;
  recentes(quantidade?: number): Promise<Produto[]>;
  sugestoesBusca(termo: string, quantidade?: number): Promise<string[]>;
}
