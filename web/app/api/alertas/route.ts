import { NextResponse, type NextRequest } from "next/server";
import { alertaVisitanteSchema } from "@/lib/api/conta/contrato";
import { criarAlertaVisitante } from "@/lib/api/conta/servidor";
import { lerJson, respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const entrada = alertaVisitanteSchema.parse(await lerJson(request));
    await criarAlertaVisitante(entrada.email, entrada.slug);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
