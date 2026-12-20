import { cookies } from "next/headers";
import { ErroCheckout } from "./erro";
import { criarCarrinho, lerCarrinho } from "./servidor";

export const COOKIE_CARRINHO = "sebo_carrinho";
const IDADE_CARRINHO = 60 * 60 * 24 * 30;

export async function obterIdCarrinho(): Promise<string> {
  const armazenamento = await cookies();
  const salvo = armazenamento.get(COOKIE_CARRINHO)?.value;
  if (salvo) {
    try {
      await lerCarrinho(salvo);
      return salvo;
    } catch (erro) {
      if (!(erro instanceof ErroCheckout) || erro.status !== 404) throw erro;
    }
  }
  const id = await criarCarrinho();
  armazenamento.set(COOKIE_CARRINHO, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: IDADE_CARRINHO,
  });
  return id;
}

export function respostaErroCheckout(erro: unknown): Response {
  if (erro instanceof ErroCheckout) {
    return Response.json({
      erro: erro.message,
      codigo: erro.codigo,
      ...(erro.detalhes !== undefined ? { detalhes: erro.detalhes } : {}),
    }, { status: erro.status });
  }
  return Response.json({ erro: "Não foi possível concluir esta etapa da compra.", codigo: "erro-interno" }, { status: 500 });
}

export async function lerJsonCheckout(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ErroCheckout("A solicitação precisa ser um JSON válido.", "json-invalido", 400);
  }
}
