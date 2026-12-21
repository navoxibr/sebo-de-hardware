import { NextResponse, type NextRequest } from "next/server";
import { enviarVerificacaoConta, obterVerificacaoConta, tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

export async function GET() {
  try {
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json(await obterVerificacaoConta(token), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json(await enviarVerificacaoConta(token), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
