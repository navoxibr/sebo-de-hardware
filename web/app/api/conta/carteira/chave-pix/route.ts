import { z } from "zod";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { cadastrarChavePixConta } from "@/lib/carteira/servidor";
import { respostaErroCarteira } from "@/lib/carteira/rotas";

const entradaSchema = z.object({ tipo: z.literal("cpf") }).strict();

export async function POST(request: Request) {
  try {
    const token = await tokenSessaoObrigatorio();
    entradaSchema.parse(await request.json());
    return Response.json(await cadastrarChavePixConta(token), { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCarteira(erro);
  }
}
