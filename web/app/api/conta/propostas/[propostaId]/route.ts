import { z } from "zod";
import { NextResponse, type NextRequest } from "next/server";
import { responderProposta } from "@/lib/api/mensagens/servidor";
import { lerJson, respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

type Contexto = { params: Promise<{ propostaId: string }> };
const entrada = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("aceitar") }),
  z.object({ acao: z.literal("recusar") }),
  z.object({ acao: z.literal("contrapropor"), valorCentavos: z.number().int().min(100).max(10_000_000), validadeHoras: z.union([z.literal(24), z.literal(48)]) }),
]);

export async function PATCH(request: NextRequest, contexto: Contexto) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const { propostaId } = await contexto.params;
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json(await responderProposta(token, propostaId, entrada.parse(await lerJson(request))), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
