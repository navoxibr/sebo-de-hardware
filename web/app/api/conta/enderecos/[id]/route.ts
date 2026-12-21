import { NextResponse, type NextRequest } from "next/server";
import { editarEnderecoConta, excluirEnderecoConta, tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { lerJson, respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

type Contexto = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, contexto: Contexto) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const { id } = await contexto.params;
    const entrada = await lerJson(request);
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json({ endereco: await editarEnderecoConta(token, id, entrada) });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}

export async function DELETE(request: NextRequest, contexto: Contexto) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const { id } = await contexto.params;
    const token = await tokenSessaoObrigatorio();
    await excluirEnderecoConta(token, id);
    return new NextResponse(null, { status: 204 });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
