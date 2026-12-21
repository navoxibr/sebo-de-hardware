import type { Categoria, CategoriaSlug, Condicao } from "./types";

/** Sem e-mail configurado, o rodapé não exibe um canal de suporte inexistente. */
export const EMAIL_SUPORTE = process.env.NEXT_PUBLIC_EMAIL_SUPORTE?.trim() ?? "";

/** Chat e propostas só aparecem quando os fluxos do card #23 estiverem prontos. */
export const FUNCIONALIDADES = {
  chatVendedor: false,
  propostas: false,
} as const;

export const CATEGORIAS: Categoria[] = [
  { slug: "placas-de-video", nome: "Placas de vídeo", etiquetaChaves: ["Memória", "Consumo", "Slot"] },
  { slug: "processadores", nome: "Processadores", etiquetaChaves: ["Núcleos", "Clock", "Socket"] },
  { slug: "memorias", nome: "Memórias RAM", etiquetaChaves: ["Capacidade", "Frequência", "Formato"] },
  { slug: "armazenamento", nome: "Armazenamento", etiquetaChaves: ["Capacidade", "Interface", "Leitura"] },
  { slug: "fontes", nome: "Fontes", etiquetaChaves: ["Potência", "Certificação", "Cabos"] },
  { slug: "placas-mae", nome: "Placas-mãe", etiquetaChaves: ["Socket", "Chipset", "Formato"] },
  { slug: "gabinetes", nome: "Gabinetes", etiquetaChaves: ["Formato", "Painel", "Ventoinhas"] },
  { slug: "perifericos", nome: "Periféricos", etiquetaChaves: ["Tipo", "Conexão", "Destaque"] },
];

export const CONDICOES: Record<
  Condicao,
  { nome: string; descricao: string; fatorPreco: number }
> = {
  impecavel: {
    nome: "Impecável",
    descricao: "Sem marcas visíveis de uso. Parece nova.",
    fatorPreco: 0.74,
  },
  "muito-bom": {
    nome: "Muito bom",
    descricao: "Marcas leves de uso, só vistas de perto. Funciona como nova.",
    fatorPreco: 0.64,
  },
  bom: {
    nome: "Bom",
    descricao: "Marcas de uso visíveis, sem afetar o funcionamento.",
    fatorPreco: 0.54,
  },
  "com-marcas": {
    nome: "Com marcas",
    descricao:
      "Arranhões ou amassados claros. O vendedor informa o estado de funcionamento; costuma ter o menor preço.",
    fatorPreco: 0.44,
  },
};

/** Chaves de `especificacoes` que viram filtro em cada categoria. */
export const FACETAS_SPEC: Record<CategoriaSlug, string[]> = {
  "placas-de-video": ["Modelo", "Série", "Memória"],
  processadores: ["Socket", "Núcleos"],
  memorias: ["Tipo", "Capacidade", "Formato"],
  armazenamento: ["Interface", "Capacidade"],
  fontes: ["Potência", "Certificação"],
  "placas-mae": ["Socket", "Chipset"],
  gabinetes: ["Formato"],
  perifericos: ["Tipo"],
};

export const ORDENACOES = [
  ["destaque", "Em destaque"],
  ["menor-preco", "Menor preço"],
  ["maior-preco", "Maior preço"],
  ["recentes", "Mais recentes"],
  ["maior-economia", "Maior economia"],
] as const;

export const POR_PAGINA = 24;
