import { REGRAS } from "./config";
import type { Produto } from "./types";

export function precoPix(produto: Pick<Produto, "preco">): number {
  // arredonda para reais inteiros: preço de loja sem centavos quebrados
  return Math.round((produto.preco * (1 - REGRAS.descontoPix)) / 100) * 100;
}

/** Parcela sem juros em centavos. */
export function valorParcela(total: number, parcelas: number): number {
  return Math.round(total / parcelas);
}

/** Economia em % do Pix contra a peça nova (inteiro). */
export function economiaPercentual(
  produto: Pick<Produto, "preco" | "precoNovo">,
): number {
  const pix = precoPix(produto);
  return Math.round((1 - pix / produto.precoNovo) * 100);
}
