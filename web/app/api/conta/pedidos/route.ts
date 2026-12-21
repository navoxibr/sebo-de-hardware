import { respostaErroConta } from "@/lib/api/conta/rotas";
import { respostaErroCheckout } from "@/lib/api/checkout/rotas";
import { listarPedidos } from "@/lib/api/checkout/servidor";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

export async function GET() {
  try {
    const token = await tokenSessaoObrigatorio();
    return Response.json({ pedidos: await listarPedidos(token) }, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    const respostaConta = respostaErroConta(erro);
    return respostaConta.status === 500 ? respostaErroCheckout(erro) : respostaConta;
  }
}
