import { NextResponse } from "next/server";
import { encerrarSessao, apagarCookieSessao, lerTokenSessao, lerUsuarioSessao } from "@/lib/api/conta/servidor";
import { respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";
import type { NextRequest } from "next/server";

export async function GET() {
  try {
    const token = await lerTokenSessao();
    const usuario = await lerUsuarioSessao(token);
    if (token && !usuario) await apagarCookieSessao();
    return NextResponse.json({ usuario });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}

export async function DELETE(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const token = await lerTokenSessao();
    await encerrarSessao(token);
    await apagarCookieSessao();
    return new NextResponse(null, { status: 204 });
  } catch (erro) {
    await apagarCookieSessao();
    return respostaErroConta(erro);
  }
}
