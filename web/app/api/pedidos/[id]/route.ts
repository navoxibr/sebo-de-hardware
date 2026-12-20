import { obterPedido } from "@/lib/api/checkout/servidor";
import { respostaErroCheckout } from "@/lib/api/checkout/rotas";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    return Response.json(await obterPedido(id), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCheckout(erro);
  }
}
