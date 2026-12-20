import { z } from "zod";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { saqueEntradaSchema, saqueRespostaSchema } from "@/lib/carteira/contrato";
import { respostaErroCarteira } from "@/lib/carteira/rotas";
import { solicitarSaqueConta } from "@/lib/carteira/servidor";

const chaveIdempotenciaSchema = z.string().trim().min(20).max(200);

export async function POST(request: Request) {
  try {
    const token = await tokenSessaoObrigatorio();
    const chave = chaveIdempotenciaSchema.parse(request.headers.get("idempotency-key"));
    const entrada = saqueEntradaSchema.parse(await request.json());
    const saque = saqueRespostaSchema.parse(await solicitarSaqueConta(token, entrada.valor, chave));
    return Response.json(saque, { status: 202, headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCarteira(erro);
  }
}
