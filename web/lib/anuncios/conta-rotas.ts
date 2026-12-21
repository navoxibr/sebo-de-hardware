import { ZodError } from "zod";
import { ErroContaHttp } from "@/lib/api/conta/http";
import { ErroContaMock } from "@/lib/api/conta/mock";
import { ErroAnuncioConta } from "./conta-erro";

export function respostaErroAnuncioConta(erro: unknown): Response {
  if (erro instanceof ZodError) return Response.json({ erro: "Confira os dados e tente novamente.", codigo: "dados-invalidos" }, { status: 400 });
  if (erro instanceof ErroAnuncioConta || erro instanceof ErroContaHttp || erro instanceof ErroContaMock) {
    return Response.json({ erro: erro.message, codigo: erro.codigo }, { status: erro.status, headers: { "Cache-Control": "no-store" } });
  }
  if (erro instanceof SyntaxError) return Response.json({ erro: "O pedido não contém um JSON válido.", codigo: "json-invalido" }, { status: 400 });
  return Response.json({ erro: "Não foi possível concluir esta ação agora.", codigo: "erro-interno" }, { status: 500 });
}
