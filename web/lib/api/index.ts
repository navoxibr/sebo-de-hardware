import "server-only";
import { ErroApi } from "./http/erro";
import { repositorioMock } from "./mock";
import { repositorioHttp } from "./http/repositorio";
import type { Repositorio } from "./repositorio";

/** Modo mock é seguro e previsível por padrão; HTTP só é ativado no servidor. */
const modo = process.env.SEBO_API_MODO?.trim().toLowerCase() || "mock";
if (modo !== "mock" && modo !== "http") {
  throw new ErroApi("SEBO_API_MODO deve ser 'mock' ou 'http'.", "configuracao");
}

export const api: Repositorio = modo === "http" ? repositorioHttp : repositorioMock;
export const apiModo: "mock" | "http" = modo;
export type { Repositorio } from "./repositorio";
