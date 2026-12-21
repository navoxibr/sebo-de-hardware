import { z } from "zod";
import type { NextRequest } from "next/server";
import { cotarFreteProduto } from "@/lib/api/checkout/servidor";
import { lerJsonCheckout, respostaErroCheckout } from "@/lib/api/checkout/rotas";
import { ErroCheckout } from "@/lib/api/checkout/erro";
import { validarOrigem } from "@/lib/api/conta/rotas";

const entrada = z.object({
  slug: z.string().min(1).max(160),
  cep: z.string().regex(/^\d{8}$/),
  cidade: z.string().min(1).max(120),
  uf: z.string().length(2),
});

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const dados = entrada.safeParse(await lerJsonCheckout(request));
    if (!dados.success) throw new ErroCheckout("Confira o CEP e a peça para consultar o frete.", "dados-invalidos", 400);
    const cotacao = await cotarFreteProduto(dados.data.slug, dados.data.cep, dados.data.cidade, dados.data.uf);
    return Response.json(cotacao, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCheckout(erro);
  }
}
