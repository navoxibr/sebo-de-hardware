import { z } from "zod";
import { NextResponse, type NextRequest } from "next/server";
import { enviarMensagem } from "@/lib/api/mensagens/servidor";
import { lerJson, respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

type Contexto = { params: Promise<{ conversaId: string }> };
const entrada = z.object({ texto: z.string().trim().min(1).max(1000), chaveIdempotencia: z.string().min(16).max(80) });

export async function POST(request: NextRequest, contexto: Contexto) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const { conversaId } = await contexto.params;
    const token = await tokenSessaoObrigatorio();
    const dados = entrada.parse(await lerJson(request));
    const resultado = await enviarMensagem(token, conversaId, dados.texto, dados.chaveIdempotencia);
    return NextResponse.json(resultado, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
