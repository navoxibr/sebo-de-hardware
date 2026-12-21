import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { ErroCheckout } from "@/lib/api/checkout/erro";
import {
  alterarItens,
  criarCarrinho,
  lerCarrinho,
} from "@/lib/api/checkout/servidor";
import {
  COOKIE_CARRINHO_DIRETO,
  IDADE_COMPRA_DIRETA_SEGUNDOS,
  obterIdCarrinho,
  lerJsonCheckout,
  respostaErroCheckout,
} from "@/lib/api/checkout/rotas";
import { api } from "@/lib/api";
import { validarOrigem } from "@/lib/api/conta/rotas";
import { produtoEstaDisponivel } from "@/lib/types";

const entrada = z.object({ slug: z.string().trim().min(1).max(160) });

export async function GET() {
  try {
    const id = await obterIdCarrinho("direto");
    const carrinho = await lerCarrinho(id);
    if (carrinho.itens.length !== 1) {
      throw new ErroCheckout("Esta compra direta não contém uma peça válida. Volte ao anúncio para começar de novo.", "compra-direta-invalida", 409);
    }
    return Response.json(carrinho, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCheckout(erro);
  }
}

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const dados = entrada.safeParse(await lerJsonCheckout(request));
    if (!dados.success) throw new ErroCheckout("Escolha uma peça disponível para a compra direta.", "dados-invalidos", 400);
    const produto = await api.buscarPorSlug(dados.data.slug);
    if (!produto) throw new ErroCheckout("Essa peça não está mais no catálogo.", "produto-nao-encontrado", 404);
    if (!produtoEstaDisponivel(produto.status)) {
      throw new ErroCheckout("Essa peça não está disponível para compra. Confira o anúncio.", "item-indisponivel", 409);
    }

    const id = await criarCarrinho();
    await alterarItens(id, "adicionar", [produto.slug]);
    const carrinho = await lerCarrinho(id);
    if (carrinho.itens.length !== 1) throw new ErroCheckout("Não foi possível preparar a compra direta.", "compra-direta-invalida", 409);

    (await cookies()).set(COOKIE_CARRINHO_DIRETO, id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api",
      maxAge: IDADE_COMPRA_DIRETA_SEGUNDOS,
    });
    return Response.json(carrinho, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCheckout(erro);
  }
}

export async function DELETE(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  (await cookies()).set(COOKIE_CARRINHO_DIRETO, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api",
    maxAge: 0,
  });
  return Response.json({ removida: true }, { headers: { "Cache-Control": "no-store" } });
}
