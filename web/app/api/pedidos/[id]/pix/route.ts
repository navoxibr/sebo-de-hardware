import type { NextRequest } from "next/server";
import { regenerarPix } from "@/lib/api/checkout/servidor";
import { respostaErroCheckout } from "@/lib/api/checkout/rotas";
import { validarOrigem } from "@/lib/api/conta/rotas";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const { id } = await params;
    return Response.json(await regenerarPix(id), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCheckout(erro);
  }
}
