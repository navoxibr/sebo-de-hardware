import { NextRequest, NextResponse } from "next/server";
import { decidirAnuncioEquipe } from "@/lib/api/equipe/mock";
import { decisaoAnuncioSchema } from "@/lib/api/equipe/contrato";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { lerJsonEquipe, respostaErroEquipe, validarOrigemEquipe } from "@/lib/api/equipe/rotas";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const origemInvalida = validarOrigemEquipe(request);
  if (origemInvalida) return origemInvalida;
  try {
    const equipe = await exigirPermissaoEquipe("anuncios:decidir");
    const { id } = await context.params;
    const decisao = decisaoAnuncioSchema.parse(await lerJsonEquipe(request));
    return NextResponse.json(decidirAnuncioEquipe(id, decisao, equipe));
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
