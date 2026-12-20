import { NextRequest, NextResponse } from "next/server";
import { filtroSinaisEquipeSchema } from "@/lib/api/equipe/contrato";
import { listarSinaisRiscoEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { respostaErroEquipe } from "@/lib/api/equipe/rotas";

export async function GET(request: NextRequest) {
  try {
    await exigirPermissaoEquipe("riscos:ler");
    const filtro = filtroSinaisEquipeSchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    return NextResponse.json(listarSinaisRiscoEquipe(filtro));
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
