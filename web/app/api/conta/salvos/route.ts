import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { obterResumoConta, definirSalvoConta, tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { lerJson, respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

const entradaSchema = z.object({ slug: z.string().min(1).max(160), salvo: z.boolean() }).strict();

export async function GET() {
  try {
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json({ salvos: (await obterResumoConta(token)).salvos });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const entrada = entradaSchema.parse(await lerJson(request));
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json({ salvos: await definirSalvoConta(token, entrada.slug, entrada.salvo) });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
