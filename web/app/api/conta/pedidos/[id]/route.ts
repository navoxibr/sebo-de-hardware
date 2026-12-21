import { respostaErroConta } from "@/lib/api/conta/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { obterPedidoConta } from "@/lib/api/checkout/servidor";
import { respostaErroCheckout } from "@/lib/api/checkout/rotas";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    return Response.json(await obterPedidoConta(id, await tokenSessaoObrigatorio()), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    const respostaConta = respostaErroConta(erro);
    if (respostaConta.status !== 500) return respostaConta;
    return respostaErroCheckout(erro);
  }
}
