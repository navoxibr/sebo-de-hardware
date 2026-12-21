import { NextResponse, type NextRequest } from "next/server";
import { uploadVerificacaoEntradaSchema } from "@/lib/api/conta/contrato";
import { solicitarUploadVerificacao, tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { lerJson, respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const entrada = uploadVerificacaoEntradaSchema.parse(await lerJson(request));
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json(await solicitarUploadVerificacao(token, entrada), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
