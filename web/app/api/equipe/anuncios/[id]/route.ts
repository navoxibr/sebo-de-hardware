import { NextResponse } from "next/server";
import { obterAnuncioEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { respostaErroEquipe, respostaNaoEncontrada } from "@/lib/api/equipe/rotas";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await exigirPermissaoEquipe("anuncios:ler");
    const { id } = await context.params;
    const anuncio = obterAnuncioEquipe(id);
    return anuncio ? NextResponse.json(anuncio) : respostaNaoEncontrada();
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
