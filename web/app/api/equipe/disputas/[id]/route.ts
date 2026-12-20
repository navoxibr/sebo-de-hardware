import { NextResponse } from "next/server";
import { obterDisputaEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { respostaErroEquipe, respostaNaoEncontrada } from "@/lib/api/equipe/rotas";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await exigirPermissaoEquipe("disputas:ler");
    const { id } = await context.params;
    const disputa = obterDisputaEquipe(id);
    return disputa ? NextResponse.json(disputa) : respostaNaoEncontrada();
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
