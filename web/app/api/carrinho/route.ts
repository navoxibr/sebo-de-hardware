import { z } from "zod";
import type { NextRequest } from "next/server";
import { alterarItens, lerCarrinho } from "@/lib/api/checkout/servidor";
import { guardarIdCarrinho, obterIdCarrinho, lerJsonCheckout, respostaErroCheckout } from "@/lib/api/checkout/rotas";
import { validarOrigem } from "@/lib/api/conta/rotas";

const alteracao = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("adicionar"), slug: z.string().min(1).max(160) }),
  z.object({ acao: z.literal("remover"), slug: z.string().min(1).max(160) }),
  z.object({ acao: z.literal("substituir"), slugs: z.array(z.string().min(1).max(160)).max(30) }),
]);

export async function GET() {
  try {
    return Response.json(await lerCarrinho(await obterIdCarrinho()), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCheckout(erro);
  }
}

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const dados = alteracao.parse(await lerJsonCheckout(request));
    const id = await obterIdCarrinho();
    const slugs = dados.acao === "substituir" ? dados.slugs : [dados.slug];
    const carrinho = await alterarItens(id, dados.acao, slugs);
    await guardarIdCarrinho(carrinho.id);
    return Response.json(carrinho, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCheckout(erro);
  }
}
