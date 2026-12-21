import { NextRequest, NextResponse } from "next/server";
import { listarDenunciasEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { lerFiltroEquipe, respostaErroEquipe } from "@/lib/api/equipe/rotas";

export async function GET(request: NextRequest) {
  try {
    await exigirPermissaoEquipe("denuncias:ler");
    return NextResponse.json(listarDenunciasEquipe(lerFiltroEquipe(request.url)));
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
