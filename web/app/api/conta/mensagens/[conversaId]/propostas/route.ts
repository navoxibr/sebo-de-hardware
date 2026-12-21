import { z } from "zod";
import { NextResponse, type NextRequest } from "next/server";
import { criarProposta } from "@/lib/api/mensagens/servidor";
import { lerJson, respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

type Contexto = { params: Promise<{ conversaId: string }> };
const entrada = z.object({ valorCentavos: z.number().int().min(100).max(10_000_000), validadeHoras: z.union([z.literal(24), z.literal(48)]) });

export async function POST(request: NextRequest, contexto: Contexto) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const { conversaId } = await contexto.params;
    const token = await tokenSessaoObrigatorio();
    const dados = entrada.parse(await lerJson(request));
    return NextResponse.json(await criarProposta(token, conversaId, dados), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
