import { NextResponse } from "next/server";
import { obterDestaquesEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { respostaErroEquipe } from "@/lib/api/equipe/rotas";

export async function GET() {
  try {
    await exigirPermissaoEquipe("destaques:ler");
    return NextResponse.json(obterDestaquesEquipe(), { headers: { "cache-control": "no-store" } });
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
