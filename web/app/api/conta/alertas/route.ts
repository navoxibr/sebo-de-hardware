import { NextResponse } from "next/server";
import { obterResumoConta, tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { respostaErroConta } from "@/lib/api/conta/rotas";

export async function GET() {
  try {
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json({ alertas: (await obterResumoConta(token)).alertas });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
