import { NextRequest, NextResponse } from "next/server";
import { decidirDenunciaEquipe } from "@/lib/api/equipe/mock";
import { decisaoDenunciaSchema } from "@/lib/api/equipe/contrato";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { lerJsonEquipe, respostaErroEquipe, validarOrigemEquipe } from "@/lib/api/equipe/rotas";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const origemInvalida = validarOrigemEquipe(request);
  if (origemInvalida) return origemInvalida;
  try {
    const equipe = await exigirPermissaoEquipe("denuncias:decidir");
    const { id } = await context.params;
    const decisao = decisaoDenunciaSchema.parse(await lerJsonEquipe(request));
    return NextResponse.json(decidirDenunciaEquipe(id, decisao, equipe));
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
