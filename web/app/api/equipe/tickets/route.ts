import { NextRequest, NextResponse } from "next/server";
import { filtroTicketsEquipeSchema } from "@/lib/api/equipe/contrato";
import { listarTicketsEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { respostaErroEquipe } from "@/lib/api/equipe/rotas";

export async function GET(request: NextRequest) {
  try {
    await exigirPermissaoEquipe("tickets:ler");
    const filtro = filtroTicketsEquipeSchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    return NextResponse.json(listarTicketsEquipe(filtro));
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
