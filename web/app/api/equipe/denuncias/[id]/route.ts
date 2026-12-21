import { NextResponse } from "next/server";
import { obterDenunciaEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { respostaErroEquipe, respostaNaoEncontrada } from "@/lib/api/equipe/rotas";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await exigirPermissaoEquipe("denuncias:ler");
    const { id } = await context.params;
    const denuncia = obterDenunciaEquipe(id);
    return denuncia ? NextResponse.json(denuncia) : respostaNaoEncontrada();
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
