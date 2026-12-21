import type { NextRequest } from "next/server";
import { ErroCheckout } from "@/lib/api/checkout/erro";
import { obterIdCarrinho, respostaErroCheckout } from "@/lib/api/checkout/rotas";
import { mesclarCarrinho } from "@/lib/api/checkout/servidor";
import { validarOrigem } from "@/lib/api/conta/rotas";
import { lerTokenSessao } from "@/lib/api/conta/servidor";

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const token = await lerTokenSessao();
    if (!token) throw new ErroCheckout("Entre para mesclar seu carrinho.", "nao-autenticado", 401);
    return Response.json(await mesclarCarrinho(await obterIdCarrinho(), token), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCheckout(erro);
  }
}
