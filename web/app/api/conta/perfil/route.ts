import { NextResponse, type NextRequest } from "next/server";
import { perfilEntradaSchema } from "@/lib/api/conta/contrato";
import { atualizarPerfilConta, tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { lerJson, respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

export async function PATCH(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const entrada = perfilEntradaSchema.parse(await lerJson(request));
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json(await atualizarPerfilConta(token, entrada));
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
