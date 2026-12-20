import { confirmarChavePixEntradaSchema } from "@/lib/carteira/contrato";
import { confirmarChavePixConta } from "@/lib/carteira/servidor";
import { respostaErroCarteira } from "@/lib/carteira/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

export async function POST(request: Request) {
  try {
    const token = await tokenSessaoObrigatorio();
    const entrada = confirmarChavePixEntradaSchema.parse(await request.json());
    return Response.json(await confirmarChavePixConta(token, entrada.desafioId, entrada.codigo), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCarteira(erro);
  }
}
