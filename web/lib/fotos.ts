import type { CategoriaSlug } from "./types";

/**
 * Fotos ILUSTRATIVAS da categoria (Unsplash, ver public/fotos/CREDITOS.md).
 * Não são fotos da unidade à venda: trocar pelas reais antes do lançamento.
 */
import manifest from "../public/fotos/manifest.json";

type Grupo = keyof typeof manifest;

const GRUPO_POR_CATEGORIA: Partial<Record<CategoriaSlug, Grupo>> = {
  "placas-de-video": "placas-de-video",
  processadores: "processadores",
  memorias: "memorias",
  armazenamento: "armazenamento",
  fontes: "fontes",
  "placas-mae": "placas-mae",
  gabinetes: "gabinetes",
};

const GRUPO_POR_TIPO: Record<string, Grupo> = {
  Teclado: "teclados",
  Mouse: "mouses",
  Headset: "headsets",
  Monitor: "monitores",
  Webcam: "webcams",
};

/** Escolhe até `quantidade` fotos do grupo, começando por `indice` (determinístico). */
export function fotosDaPeca(categoria: CategoriaSlug, tipo: string, indice: number, quantidade = 4): string[] {
  const grupo = GRUPO_POR_CATEGORIA[categoria] ?? GRUPO_POR_TIPO[tipo];
  if (!grupo) return [];
  const lista = manifest[grupo];
  const n = Math.min(quantidade, lista.length);
  return Array.from({ length: n }, (_, i) => `/fotos/${grupo}/${lista[(indice + i) % lista.length].arquivo}`);
}

/** Fotos largas para o hero e seções de destaque. */
export const FOTOS_HERO = manifest.hero.map((f) => `/fotos/hero/${f.arquivo}`);

/** Foto de capa de cada categoria (usada nos blocos e no mega-menu). */
export function fotoDaCategoria(categoria: CategoriaSlug): string | undefined {
  const grupo = GRUPO_POR_CATEGORIA[categoria];
  if (grupo) return `/fotos/${grupo}/${manifest[grupo][0].arquivo}`;
  return `/fotos/teclados/${manifest.teclados[0].arquivo}`;
}

/** Fotos largas (2000×1000) do hero em carrossel. */
export const FOTOS_DESTAQUE = [1, 2, 3, 4, 5].map((n) => `/fotos/destaque/destaque-${n}.webp`);
