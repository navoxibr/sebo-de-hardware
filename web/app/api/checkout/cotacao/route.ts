import { z } from "zod";
import type { NextRequest } from "next/server";
import { cotarCheckout } from "@/lib/api/checkout/servidor";
import { obterIdCarrinho, lerJsonCheckout, respostaErroCheckout } from "@/lib/api/checkout/rotas";
import { ErroCheckout } from "@/lib/api/checkout/erro";
import { validarOrigem } from "@/lib/api/conta/rotas";

const entrada = z.object({
  cep: z.string().regex(/^\d{8}$/),
  pagamento: z.enum(["pix", "cartao", "boleto"]),
  cupom: z.string().trim().max(80).optional(),
  fretes: z.record(z.string(), z.string()).default({}),
  modo: z.enum(["carrinho", "direto"]).default("carrinho"),
});

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const dados = entrada.safeParse(await lerJsonCheckout(request));
    if (!dados.success) throw new ErroCheckout("Confira o CEP e as opções de checkout.", "dados-invalidos", 400);
    const { modo, ...entradaCheckout } = dados.data;
    const cotacao = await cotarCheckout(await obterIdCarrinho(modo), entradaCheckout);
    return Response.json(cotacao, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCheckout(erro);
  }
}
