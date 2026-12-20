import type { NextRequest } from "next/server";
import { respostaErroCheckout } from "@/lib/api/checkout/rotas";
import { confirmarRecebimentoPedido, obterPedidoConta } from "@/lib/api/checkout/servidor";
import { respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const { id } = await params;
    const token = await tokenSessaoObrigatorio();
    await obterPedidoConta(id, token);
    const pedido = await confirmarRecebimentoPedido(id, token);
    return Response.json({ pedido }, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    const respostaConta = respostaErroConta(erro);
    return respostaConta.status === 500 ? respostaErroCheckout(erro) : respostaConta;
  }
}
