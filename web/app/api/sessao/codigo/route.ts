import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { emailContaSchema } from "@/lib/api/conta/contrato";
import { pedirCodigoConta, reenviarCodigoConta } from "@/lib/api/conta/servidor";
import { lerJson, respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

const entradaSchema = z.object({
  email: emailContaSchema,
  challengeId: z.string().min(1).optional(),
}).strict();

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const entrada = entradaSchema.parse(await lerJson(request));
    const resposta = entrada.challengeId
      ? await reenviarCodigoConta(entrada.email, entrada.challengeId)
      : await pedirCodigoConta(entrada.email);
    return NextResponse.json(resposta);
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
