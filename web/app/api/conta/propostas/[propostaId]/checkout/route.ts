import { NextResponse, type NextRequest } from "next/server";
import { carregarCheckoutProposta, comprarProposta } from "@/lib/api/mensagens/servidor";
import { respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

type Contexto = { params: Promise<{ propostaId: string }> };

export async function GET(_request: NextRequest, contexto: Contexto) {
  try {
    const { propostaId } = await contexto.params;
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json(await carregarCheckoutProposta(token, propostaId), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}

export async function POST(request: NextRequest, contexto: Contexto) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const { propostaId } = await contexto.params;
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json(await comprarProposta(token, propostaId), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
