import { NextRequest, NextResponse } from "next/server";
import { periodoMetricasEquipeSchema } from "@/lib/api/equipe/contrato";
import { obterMetricasEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { respostaErroEquipe } from "@/lib/api/equipe/rotas";

export async function GET(request: NextRequest) {
  try {
    await exigirPermissaoEquipe("metricas:ler");
    const periodo = periodoMetricasEquipeSchema.parse(new URL(request.url).searchParams.get("periodo") ?? "30d");
    return NextResponse.json(obterMetricasEquipe(periodo), { headers: { "cache-control": "no-store" } });
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
