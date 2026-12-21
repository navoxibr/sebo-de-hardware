import { ZodError } from "zod";
import { ErroCarteira } from "./erro";
import { ErroContaHttp } from "@/lib/api/conta/http";
import { ErroContaMock } from "@/lib/api/conta/mock";

export function respostaErroCarteira(erro: unknown): Response {
  if (erro instanceof ZodError) return Response.json({ erro: "Confira a página solicitada e tente novamente.", codigo: "pagina-invalida" }, { status: 400 });
  if (erro instanceof ErroCarteira || erro instanceof ErroContaHttp || erro instanceof ErroContaMock) {
    return Response.json({ erro: erro.message, codigo: erro.codigo }, { status: erro.status, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ erro: "Não foi possível carregar sua carteira agora.", codigo: "erro-interno" }, { status: 500 });
}
