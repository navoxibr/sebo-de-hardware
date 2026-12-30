import { cookies } from "next/headers";
import { ErroCheckout } from "./erro";
import { criarCarrinho, lerCarrinho } from "./servidor";

export const COOKIE_CARRINHO = "sebo_carrinho";
export const COOKIE_CARRINHO_DIRETO = "sebo_compra_direta";
const IDADE_CARRINHO = 60 * 60 * 24 * 30;
export const IDADE_COMPRA_DIRETA_SEGUNDOS = 60 * 30;

export async function obterIdCarrinho(modo: "carrinho" | "direto" = "carrinho"): Promise<string> {
  const armazenamento = await cookies();
  const nomeCookie = modo === "direto" ? COOKIE_CARRINHO_DIRETO : COOKIE_CARRINHO;
  const salvo = armazenamento.get(nomeCookie)?.value;
  if (salvo) {
    try {
      await lerCarrinho(salvo);
      return salvo;
    } catch (erro) {
      if (!(erro instanceof ErroCheckout) || erro.status !== 404) throw erro;
      if (modo === "direto") {
        armazenamento.set(COOKIE_CARRINHO_DIRETO, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api", maxAge: 0 });
        throw new ErroCheckout("Esta compra direta expirou. Volte ao anúncio para começar de novo.", "compra-direta-expirada", 404);
      }
    }
  }
  if (modo === "direto") throw new ErroCheckout("Esta compra direta não está mais disponível. Volte ao anúncio para começar de novo.", "compra-direta-expirada", 404);
  const id = await criarCarrinho();
  await guardarIdCarrinho(id);
  return id;
}

/** Na API o id muda junto com os itens, então cada alteração regrava o cookie. */
export async function guardarIdCarrinho(id: string): Promise<void> {
  (await cookies()).set(COOKIE_CARRINHO, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: IDADE_CARRINHO,
  });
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
