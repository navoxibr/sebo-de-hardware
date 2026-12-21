import { respostaErroVendas } from "@/lib/api/vendas/rotas";
import { listarVendasConta } from "@/lib/api/vendas/servidor";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

export async function GET() {
  try {
    const token = await tokenSessaoObrigatorio();
    const vendas = await listarVendasConta(token);
    return Response.json({ vendas }, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroVendas(erro);
  }
}
