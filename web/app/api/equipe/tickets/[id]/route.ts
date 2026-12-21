import { NextRequest, NextResponse } from "next/server";
import { obterTicketEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { respostaErroEquipe } from "@/lib/api/equipe/rotas";
import { ErroEquipe } from "@/lib/api/equipe/mock";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    await exigirPermissaoEquipe("tickets:ler");
    const { id } = await context.params;
    const ticket = obterTicketEquipe(id);
    if (!ticket) throw new ErroEquipe("Este ticket não foi encontrado.", "ticket-nao-encontrado", 404);
    return NextResponse.json(ticket);
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
