import { configuracaoApi } from "../http/cliente";

export class ErroContaHttp extends Error {
  constructor(
    message: string,
    readonly codigo: string,
    readonly status: number,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "ErroContaHttp";
  }
}

const MENSAGENS_CPF: Record<string, string> = {
  cpf_taken: "Este CPF já está em outra conta. Entre com o e-mail dela ou fale com o suporte.",
  cpf_invalid: "CPF inválido. Confira os 11 números.",
};

export async function requisitarContaBack<T = unknown>(
  caminho: string,
  opcoes: { token?: string; metodo?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; corpo?: unknown } = {},
): Promise<T> {
  const { baseUrl, chave } = configuracaoApi();
  const url = new URL(caminho.replace(/^\/+/, ""), baseUrl);
  const headers = new Headers({
    accept: "application/json",
    "x-publishable-api-key": chave,
  });
  if (opcoes.token) headers.set("authorization", `Bearer ${opcoes.token}`);
  if (opcoes.corpo !== undefined) headers.set("content-type", "application/json");

  const controller = new AbortController();
  const timeoutMs = Math.min(30_000, Math.max(500, Number(process.env.SEBO_API_TIMEOUT_MS) || 8_000));
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response: Response;
    try {
      response = await fetch(url, {
        method: opcoes.metodo ?? "GET",
        headers,
        body: opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo),
        cache: "no-store",
        signal: controller.signal,
      });
    } catch {
      if (controller.signal.aborted) {
        throw new ErroContaHttp("A conta demorou para responder. Tente novamente.", "timeout", 504);
      }
      throw new ErroContaHttp("Não foi possível acessar a conta agora. Tente novamente.", "rede", 502);
    }

    let json: unknown = null;
    if (response.status !== 204) {
      try {
        json = await response.json();
      } catch {
        if (response.ok) throw new ErroContaHttp("A conta devolveu uma resposta inválida.", "resposta-invalida", 502);
      }
    }

    if (!response.ok) {
      const payload = typeof json === "object" && json !== null ? json as Record<string, unknown> : {};
      const codigo = typeof payload.code === "string" ? payload.code : "api-conta";
      const mensagem = MENSAGENS_CPF[codigo] ?? (typeof payload.message === "string"
        ? payload.message
        : response.status === 404
          ? "Este recurso ainda aguarda a implementação do Back."
          : response.status === 401
            ? "Sua sessão terminou. Entre novamente."
            : response.status === 429
              ? "Muitas tentativas. Aguarde um pouco e tente novamente."
              : "Não foi possível concluir esta ação agora.");
      const retryAfter = Number(response.headers.get("retry-after") ?? payload.retry_after_seconds);
      throw new ErroContaHttp(mensagem, codigo, response.status, Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined);
    }
    return json as T;
  } finally {
    clearTimeout(timeout);
  }
}
