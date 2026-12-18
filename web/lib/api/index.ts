import { repositorioMock } from "./mock";
import type { Repositorio } from "./repositorio";

/** Ponto único de troca: mock hoje, backend real depois. */
export const api: Repositorio = repositorioMock;
export type { Repositorio } from "./repositorio";
