import { acaoAnuncioContaSchema } from "@/lib/anuncios/conta";
import { alterarAnuncioConta, obterAnuncioConta } from "@/lib/anuncios/conta-servidor";
import { respostaErroAnuncioConta } from "@/lib/anuncios/conta-rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { validarOrigem } from "@/lib/api/conta/rotas";
import type { NextRequest } from "next/server";

type Contexto = { params: Promise<{ id: string }> };

export async function GET(_request: Request, contexto: Contexto) {
  try {
    const token = await tokenSessaoObrigatorio();
    const { id } = await contexto.params;
    return Response.json(await obterAnuncioConta(token, id), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroAnuncioConta(erro);
  }
}

export async function PATCH(request: NextRequest, contexto: Contexto) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const token = await tokenSessaoObrigatorio();
    const { id } = await contexto.params;
    const acao = acaoAnuncioContaSchema.parse(await request.json());
    return Response.json(await alterarAnuncioConta(token, id, acao), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroAnuncioConta(erro);
  }
}
