import { NextResponse, type NextRequest } from "next/server";
import { listarMensagens } from "@/lib/api/mensagens/servidor";
import { respostaErroConta } from "@/lib/api/conta/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

export async function GET(request: NextRequest) {
  try {
    const token = await tokenSessaoObrigatorio();
    const conversaId = request.nextUrl.searchParams.get("conversa") ?? undefined;
    const anuncioId = request.nextUrl.searchParams.get("anuncio") ?? undefined;
    return NextResponse.json(await listarMensagens(token, { conversaId, anuncioId }), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
