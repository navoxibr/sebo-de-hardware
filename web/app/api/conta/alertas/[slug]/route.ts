import { NextResponse, type NextRequest } from "next/server";
import { excluirAlertaConta, tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

type Contexto = { params: Promise<{ slug: string }> };

export async function DELETE(request: NextRequest, contexto: Contexto) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const { slug } = await contexto.params;
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json({ alertas: await excluirAlertaConta(token, slug) });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
