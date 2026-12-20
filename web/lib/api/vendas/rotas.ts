import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ErroContaHttp } from "@/lib/api/conta/http";
import { ErroContaMock } from "@/lib/api/conta/mock";
import { ErroVendas } from "./erro";

export function respostaErroVendas(erro: unknown): NextResponse {
  if (erro instanceof ZodError) return NextResponse.json({ erro: "Confira os dados e tente novamente.", codigo: "dados-invalidos" }, { status: 400 });
  if (erro instanceof ErroVendas || erro instanceof ErroContaHttp || erro instanceof ErroContaMock) {
    return NextResponse.json({ erro: erro.message, codigo: erro.codigo }, { status: erro.status });
  }
  return NextResponse.json({ erro: "Não foi possível concluir esta ação agora.", codigo: "erro-interno" }, { status: 500 });
}
