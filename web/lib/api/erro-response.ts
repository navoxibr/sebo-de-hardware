import { ErroApi } from "./http/erro";

export function respostaErroApi(error: unknown): Response {
  const message = error instanceof ErroApi
    ? error.message
    : "Não foi possível consultar o catálogo agora. Tente novamente em instantes.";
  return Response.json({ erro: message }, { status: 502 });
}
