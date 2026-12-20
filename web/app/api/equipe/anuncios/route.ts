import { NextRequest, NextResponse } from "next/server";
import { listarAnunciosEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { lerFiltroEquipe, respostaErroEquipe } from "@/lib/api/equipe/rotas";

export async function GET(request: NextRequest) {
  try {
    await exigirPermissaoEquipe("anuncios:ler");
    return NextResponse.json(listarAnunciosEquipe(lerFiltroEquipe(request.url)));
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
