import { NextResponse, type NextRequest } from "next/server";
import { excluirConta, apagarCookieSessao, obterResumoConta, tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

export async function GET() {
  try {
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json(await obterResumoConta(token));
  } catch (erro) {
    return respostaErroConta(erro);
  }
}

export async function DELETE(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const token = await tokenSessaoObrigatorio();
    await excluirConta(token);
    await apagarCookieSessao();
    return new NextResponse(null, { status: 204 });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
