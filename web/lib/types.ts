export type CategoriaSlug =
  | "placas-de-video"
  | "processadores"
  | "memorias"
  | "armazenamento"
  | "fontes"
  | "placas-mae"
  | "gabinetes"
  | "perifericos";

export type Condicao = "impecavel" | "muito-bom" | "bom" | "com-marcas";

export type StatusProduto = "disponivel" | "reservado" | "vendido";

export type SeloAnuncio = "declarado" | "documentado";

export interface FaixaReferencia {
  /** Valores em centavos de real. */
  minimo: number;
  maximo: number;
  atualizadaEm?: string;
}

export interface AmostraCondicaoReferencia {
  condicao: Condicao;
  amostras: number;
  inicio: string;
  fim: string;
  minimo: number | null;
  maximo: number | null;
}

export interface PontoHistoricoReferencia {
  mes: string;
  valorMedio: number;
  amostras: number;
}

export interface ReferenciaModelo {
  origem: "demonstracao" | "api";
  minimoAmostras: number;
  condicoes: AmostraCondicaoReferencia[];
  historico: PontoHistoricoReferencia[];
}

export type ConectorAlimentacaoGpu = "6 pinos" | "8 pinos" | "2× 8 pinos" | "12VHPWR" | "12V-2x6";

export interface RequisitosCompatibilidadeGpu {
  /** Recomendação mínima declarada para a fonte, em watts. */
  potenciaMinimaFonteW: number | null;
  conectoresRequeridos: ConectorAlimentacaoGpu[] | null;
  comprimentoMm: number | null;
}

export interface DetalhesAnuncio {
  defeitos?: string[];
  reparos?: string[];
  acessorios?: string[];
  notaFiscal?: "sim" | "nao";
}

export interface ModeloHardware {
  id: string;
  slug: string;
  categoria: CategoriaSlug;
  marca: string;
  modelo: string;
  especificacoes: Record<string, string>;
  imagens: string[];
  fotosIlustrativas: boolean;
  origem: "demonstracao" | "api";
  referencia: ReferenciaModelo | null;
  compatibilidadeGpu?: RequisitosCompatibilidadeGpu | null;
  ofertas: Produto[];
}

export interface VendedorProduto {
  id: string;
  nome: string;
  apelido?: string;
  identificador?: string;
  cidade?: string;
  uf?: string;
  criadoEm?: string;
  tipoPessoa?: "pf" | "pj";
  slug?: string;
  logo?: string;
}

export interface Categoria {
  slug: CategoriaSlug;
  nome: string;
  /** Nomes das 3 especificações-chave que aparecem na Etiqueta de Garimpo. */
  etiquetaChaves: [string, string, string];
}

/** Uma das 3 especificações da Etiqueta de Garimpo (valor grande + rótulo pequeno). */
export interface ItemEtiqueta {
  valor: string;
  rotulo: string;
}

export interface Teste {
  nome: string;
  resultado: "aprovado" | "atencao";
  detalhe: string;
}

export interface ParcelaProduto {
  quantidade: number;
  valor: number;
  taxaJuros: number;
}

export interface FichaGarimpo {
  /** Identificador da unidade, ex.: SH-000482 */
  lote: string;
  origem: string;
  /** Estimativa, nunca dado medido. */
  usoEstimado: string;
  recebidoEm: string;
}

export interface Produto {
  id: string;
  slug: string;
  categoria: CategoriaSlug;
  marca: string;
  modelo: string;
  condicao: Condicao;
  status: StatusProduto;
  /** Resumo público do vendedor associado à oferta, quando vem da API. */
  vendedor?: VendedorProduto;
  /** Evidência da ficha do anúncio, quando declarada pela fonte dos dados. */
  seloAnuncio?: SeloAnuncio;
  /** Faixa de preço de referência confirmada pela fonte; nunca derivada do preço novo. */
  faixaReferencia?: FaixaReferencia;
  /** Campos declarados no anúncio; ausência significa que o vendedor não informou. */
  detalhesAnuncio?: DetalhesAnuncio;
  /** O vendedor aceita propostas quando este campo vem explicitamente como true. */
  aceitaProposta?: boolean;
  /** Requisitos de compatibilidade explícitos do modelo de GPU. */
  compatibilidadeGpu?: RequisitosCompatibilidadeGpu | null;
  /** Preço de lista em centavos (cartão). */
  preco: number;
  /** Preço Pix já calculado pelo repositório. */
  precoPix: number;
  /** Economia percentual sobre o preço de uma peça nova. */
  economiaPercentual: number;
  /** Opções de parcelamento já calculadas pelo repositório. */
  parcelas: ParcelaProduto[];
  /** Preço da mesma peça nova, em centavos, para comparação. */
  precoNovo: number;
  etiqueta: [ItemEtiqueta, ItemEtiqueta, ItemEtiqueta];
  /** Código curto estilo embalagem (ex.: KD32S22/8G). */
  codigo: string;
  especificacoes: Record<string, string>;
  testes: Teste[];
  detalhesAnuncio?: {
    defeitos?: string;
    reparos?: string;
    usadaEmMineracao?: boolean;
    temNotaFiscal?: boolean;
    temCaixa?: boolean;
    acessorios?: string[];
  };
  ficha: FichaGarimpo;
  /** Caminhos das fotos da peça. */
  imagens: string[];
  /** Texto alternativo das fotos quando informado pelo vendedor. */
  imagensAlt?: string[];
  /** true enquanto as fotos forem ilustrativas da categoria (não da unidade). */
  fotosIlustrativas: boolean;
  criadoEm: string;
}

export function produtoEstaDisponivel(status: StatusProduto): boolean {
  return status === "disponivel";
}

export type Ordenacao =
  | "destaque"
  | "menor-preco"
  | "maior-preco"
  | "recentes"
  | "maior-economia";

export interface FiltrosListagem {
  categoria?: CategoriaSlug;
  busca?: string;
  condicoes?: Condicao[];
  marcas?: string[];
  precoMin?: number;
  precoMax?: number;
  apenasDisponiveis?: boolean;
  /** Filtro por especificação: chave -> valores aceitos (ex.: Socket: ["AM4"]). */
  specs?: Record<string, string[]>;
  ordenar?: Ordenacao;
  pagina?: number;
  porPagina?: number;
}

export interface ResultadoListagem {
  itens: Produto[];
  total: number;
  pagina: number;
  porPagina: number;
  /** Facetas calculadas sobre o resultado sem paginar. */
  marcas: { valor: string; quantidade: number }[];
  condicoes: { valor: Condicao; quantidade: number }[];
  /** Facetas de especificação da categoria (chaves em FACETAS_SPEC). */
  specs: Record<string, { valor: string; quantidade: number }[]>;
  /** Menor e maior preço Pix (centavos) do resultado, para os campos de faixa. */
  faixaPix: { min: number; max: number } | null;
}
