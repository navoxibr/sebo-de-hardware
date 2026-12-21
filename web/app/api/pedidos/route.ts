import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { criarPedido } from "@/lib/api/checkout/servidor";
import { COOKIE_CARRINHO, COOKIE_CARRINHO_DIRETO, obterIdCarrinho, lerJsonCheckout, respostaErroCheckout } from "@/lib/api/checkout/rotas";
import { ErroCheckout } from "@/lib/api/checkout/erro";
import { validarOrigem } from "@/lib/api/conta/rotas";
import { lerTokenSessao, lerUsuarioSessao } from "@/lib/api/conta/servidor";

const entrada = z.object({
  email: z.string().trim().email(),
  nome: z.string().trim().min(3).max(120),
  cpf: z.string().regex(/^\d{11}$/),
  endereco: z.object({
    cep: z.string().regex(/^\d{8}$/),
    rua: z.string().trim().min(1).max(160),
    numero: z.string().trim().min(1).max(30),
    complemento: z.string().trim().max(120).optional(),
    bairro: z.string().trim().min(1).max(120),
    cidade: z.string().trim().min(1).max(120),
    uf: z.string().length(2),
  }),
  pagamento: z.enum(["pix", "cartao", "boleto"]),
  cupom: z.string().trim().max(80).optional(),
  fretes: z.record(z.string(), z.string()),
  parcela: z.number().int().min(1).max(12).optional(),
  tokenPagamento: z.string().min(1).max(2048).optional(),
  modo: z.enum(["carrinho", "direto"]).default("carrinho"),
});

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const dados = entrada.safeParse(await lerJsonCheckout(request));
    if (!dados.success) throw new ErroCheckout("Confira os dados de entrega e pagamento.", "dados-invalidos", 400);
    const { modo, ...entradaPedido } = dados.data;
    const carrinhoId = await obterIdCarrinho(modo);
    const token = await lerTokenSessao();
    const usuario = token ? await lerUsuarioSessao(token) : null;
    const chave = request.headers.get("idempotency-key")?.trim() || carrinhoId;
    if (chave.length > 200) throw new ErroCheckout("A chave de envio é inválida.", "idempotencia-invalida", 400);
    const pedido = await criarPedido(carrinhoId, entradaPedido, chave, usuario?.id, token);
    const armazenamento = await cookies();
    if (modo === "direto") {
      armazenamento.set(COOKIE_CARRINHO_DIRETO, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api",
        maxAge: 0,
      });
    } else armazenamento.delete(COOKIE_CARRINHO);
    return Response.json({ pedido }, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCheckout(erro);
  }
}
