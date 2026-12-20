import { z, type ZodType } from "zod";
import { ErroApi } from "./erro";

const PARAMS_PUBLISHABLE_KEY = "x-publishable-api-key";

export function configuracaoApi() {
  const baseUrl = process.env.SEBO_API_URL?.trim();
  const chave = process.env.SEBO_API_PUBLISHABLE_KEY?.trim();
  if (!baseUrl || !chave) {
    throw new ErroApi(
      "A integração com a loja está incompleta. Configure SEBO_API_URL e SEBO_API_PUBLISHABLE_KEY.",
      "configuracao",
    );
  }
  let url: URL;
  try {
    url = new URL(baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);
  } catch {
    throw new ErroApi("SEBO_API_URL precisa ser um endereço válido.", "configuracao");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ErroApi("SEBO_API_URL precisa usar HTTP ou HTTPS.", "configuracao");
  }
  return { baseUrl: url, chave };
}

export async function consultarApi<T>(
  caminho: string,
  parametros: Record<string, string | number | undefined>,
  schema: ZodType<T>,
): Promise<T> {
  const { baseUrl, chave } = configuracaoApi();
  const url = new URL(caminho.replace(/^\/+/, ""), baseUrl);
  for (const [key, value] of Object.entries(parametros)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  const controller = new AbortController();
  const timeoutMs = Math.min(30_000, Math.max(500, Number(process.env.SEBO_API_TIMEOUT_MS) || 8_000));
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { [PARAMS_PUBLISHABLE_KEY]: chave, accept: "application/json" },
        signal: controller.signal,
      });
    } catch {
      if (controller.signal.aborted) {
        throw new ErroApi("A loja demorou para responder. Tente novamente.", "timeout");
      }
      throw new ErroApi("Não foi possível acessar o catálogo agora.", "rede");
    }

    if (!response.ok) {
      const mensagem = response.status === 401 || response.status === 403
        ? "A chave de acesso da loja foi recusada."
        : response.status === 404
          ? "O catálogo solicitado não foi encontrado."
          : "O catálogo está temporariamente indisponível.";
      throw new ErroApi(mensagem, "http", response.status);
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch {
      throw new ErroApi("A loja devolveu uma resposta que não é JSON válido.", "resposta-invalida", response.status);
    }
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      throw new ErroApi("A resposta do catálogo veio em um formato inesperado.", "resposta-invalida", response.status);
    }
    return parsed.data;
  } finally {
    clearTimeout(timeout);
  }
}

export function validarJson<T>(schema: ZodType<T>, dado: unknown): T {
  const parsed = schema.safeParse(dado);
  if (!parsed.success) throw new ErroApi("A resposta do catálogo veio em um formato inesperado.", "resposta-invalida");
  return parsed.data;
}

export const schemaVazio = z.object({}).passthrough();
