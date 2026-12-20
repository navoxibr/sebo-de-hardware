import { NextResponse } from "next/server";
import { exportarDadosConta, tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { respostaErroConta } from "@/lib/api/conta/rotas";

export async function GET() {
  try {
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json(await exportarDadosConta(token), {
      headers: { "cache-control": "private, no-store", "content-disposition": 'attachment; filename="meus-dados-sebo-de-hardware.json"' },
    });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
