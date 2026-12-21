import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { ErroContaHttp } from "./http";
import { ErroContaMock } from "./mock";

type ErroComStatus = Error & {
  codigo?: string;
  status?: number;
  retryAfterSeconds?: number;
};

export function respostaErroConta(erro: unknown): NextResponse {
  if (erro instanceof ZodError) {
    return NextResponse.json({ erro: "Confira os dados e tente novamente.", codigo: "dados-invalidos" }, { status: 400 });
  }
  if (erro instanceof ErroContaHttp || erro instanceof ErroContaMock) {
    const corpo = {
      erro: erro.message,
      codigo: erro.codigo,
      ...(erro.retryAfterSeconds ? { retryAfterSeconds: erro.retryAfterSeconds } : {}),
    };
    return NextResponse.json(corpo, {
      status: erro.status,
      headers: erro.retryAfterSeconds ? { "retry-after": String(erro.retryAfterSeconds) } : undefined,
    });
  }
  const falha = erro as ErroComStatus;
  if (falha && typeof falha.status === "number" && typeof falha.codigo === "string") {
    return NextResponse.json({
      erro: falha.message || "Não foi possível concluir esta ação agora.",
      codigo: falha.codigo,
      ...(falha.retryAfterSeconds ? { retryAfterSeconds: falha.retryAfterSeconds } : {}),
    }, {
      status: falha.status,
      headers: falha.retryAfterSeconds ? { "retry-after": String(falha.retryAfterSeconds) } : undefined,
    });
  }
  return NextResponse.json({ erro: "Não foi possível concluir esta ação agora.", codigo: "erro-interno" }, { status: 500 });
}

export function validarOrigem(request: NextRequest): NextResponse | null {
  const origem = request.headers.get("origin");
  let origemEsperada: string;
  try {
    origemEsperada = new URL(request.url).origin;
  } catch {
    return NextResponse.json({ erro: "Origem inválida.", codigo: "origem-invalida" }, { status: 403 });
  }
  if (!origem || origem !== origemEsperada) {
    return NextResponse.json({ erro: "Esta solicitação não veio da loja.", codigo: "origem-invalida" }, { status: 403 });
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ erro: "Esta solicitação não veio da loja.", codigo: "origem-invalida" }, { status: 403 });
  }
  return null;
}

export async function lerJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    const erro = new Error("O corpo da solicitação precisa ser um JSON válido.") as ErroComStatus;
    erro.codigo = "json-invalido";
    erro.status = 400;
    throw erro;
  }
}
