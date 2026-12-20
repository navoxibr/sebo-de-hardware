import { NextRequest, NextResponse } from "next/server";
import { atualizacaoTicketEquipeSchema } from "@/lib/api/equipe/contrato";
import { atualizarTicketEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { lerJsonEquipe, respostaErroEquipe, validarOrigemEquipe } from "@/lib/api/equipe/rotas";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const origemInvalida = validarOrigemEquipe(request);
  if (origemInvalida) return origemInvalida;
  try {
    const equipe = await exigirPermissaoEquipe("tickets:decidir");
    const { id } = await context.params;
    const atualizacao = atualizacaoTicketEquipeSchema.parse(await lerJsonEquipe(request));
    return NextResponse.json(atualizarTicketEquipe(id, atualizacao, equipe));
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
