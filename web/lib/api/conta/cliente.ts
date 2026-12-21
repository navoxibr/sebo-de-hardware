export class ErroContaCliente extends Error {
  constructor(
    message: string,
    readonly codigo: string,
    readonly status: number,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "ErroContaCliente";
  }
}

export async function requisitarContaCliente<T>(
  caminho: string,
  opcoes: { metodo?: "GET" | "POST" | "PATCH" | "DELETE"; corpo?: unknown } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(caminho, {
      method: opcoes.metodo ?? "GET",
      headers: opcoes.corpo === undefined ? { accept: "application/json" } : { accept: "application/json", "content-type": "application/json" },
      body: opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo),
      cache: "no-store",
      credentials: "same-origin",
    });
  } catch {
    throw new ErroContaCliente("Não foi possível acessar sua conta. Confira a conexão e tente novamente.", "rede", 0);
  }

  if (response.status === 204) return undefined as T;
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ErroContaCliente("A conta devolveu uma resposta inválida. Tente novamente.", "resposta-invalida", 502);
  }

  if (!response.ok) {
    const data = typeof payload === "object" && payload !== null ? payload as Record<string, unknown> : {};
    throw new ErroContaCliente(
      typeof data.erro === "string" ? data.erro : "Não foi possível concluir esta ação agora.",
      typeof data.codigo === "string" ? data.codigo : "api-conta",
      response.status,
      typeof data.retryAfterSeconds === "number" ? data.retryAfterSeconds : undefined,
    );
  }
  return payload as T;
}
