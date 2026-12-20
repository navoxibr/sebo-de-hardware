import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { ErroEquipe } from "./mock";
import { filtroEquipeSchema, type FiltroEquipe } from "./contrato";
import { lerJson, validarOrigem } from "@/lib/api/conta/rotas";

export function respostaErroEquipe(erro: unknown): NextResponse {
  if (erro instanceof ZodError) {
    return NextResponse.json({ erro: "Confira os dados e tente novamente.", codigo: "dados-invalidos" }, { status: 400 });
  }
  if (erro instanceof ErroEquipe) {
    return NextResponse.json({ erro: erro.message, codigo: erro.codigo }, { status: erro.status });
  }
  return NextResponse.json({ erro: "Não foi possível concluir esta ação agora.", codigo: "erro-interno" }, { status: 500 });
}

export function validarOrigemEquipe(request: NextRequest): NextResponse | null {
  return validarOrigem(request);
}

export async function lerJsonEquipe(request: Request): Promise<unknown> {
  return lerJson(request);
}

export function lerFiltroEquipe(url: string): FiltroEquipe {
  const query = new URL(url).searchParams;
  return filtroEquipeSchema.parse({
    q: query.get("q") ?? "",
    estado: query.get("estado") ?? "todos",
    pagina: query.get("pagina") ?? "1",
  });
}

export function respostaNaoEncontrada(): NextResponse {
  return NextResponse.json({ erro: "O registro solicitado não foi encontrado.", codigo: "registro-nao-encontrado" }, { status: 404 });
}
