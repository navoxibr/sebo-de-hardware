import { NextRequest, NextResponse } from "next/server";
import { decidirDisputaEquipe } from "@/lib/api/equipe/mock";
import { decisaoDisputaSchema } from "@/lib/api/equipe/contrato";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { lerJsonEquipe, respostaErroEquipe, validarOrigemEquipe } from "@/lib/api/equipe/rotas";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const origemInvalida = validarOrigemEquipe(request);
  if (origemInvalida) return origemInvalida;
  try {
    const equipe = await exigirPermissaoEquipe("disputas:decidir");
    const { id } = await context.params;
    const decisao = decisaoDisputaSchema.parse(await lerJsonEquipe(request));
    return NextResponse.json(decidirDisputaEquipe(id, decisao, equipe));
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
