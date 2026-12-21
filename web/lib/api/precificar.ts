import type { Regras } from "./regras";
import type { ParcelaProduto } from "../types";

/** Cálculo de demonstração/normalização no limite do repositório, antes da UI. */
export function precificarProduto(preco: number, precoNovo: number, regras: Regras) {
  const precoPix = Math.round((preco * (1 - regras.descontoPix)) / 100) * 100;
  const parcelas: ParcelaProduto[] = regras.parcelas.map(({ quantidade, taxaJuros }) => ({
    quantidade,
    valor: Math.round((preco * (1 + taxaJuros)) / quantidade),
    taxaJuros,
  }));
  return {
    precoPix,
    economiaPercentual: precoNovo > 0 ? Math.round((1 - precoPix / precoNovo) * 100) : 0,
    parcelas,
  };
}

export function parcelasParaTotal(total: number, regras: Regras): ParcelaProduto[] {
  return regras.parcelas.map(({ quantidade, taxaJuros }) => ({
    quantidade,
    valor: Math.round((total * (1 + taxaJuros)) / quantidade),
    taxaJuros,
  }));
}
