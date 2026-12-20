import type { ParcelaProduto, Produto } from "./types";

export type Pagamento = "pix" | "cartao" | "boleto";
export type FormaEnvio = "pac" | "sedex";

/** Valores e prazos de frete são mock até haver transportadora. */
export const FRETES: Record<FormaEnvio, { nome: string; prazo: string; valor: number }> = {
  pac: { nome: "PAC", prazo: "7 a 10 dias úteis", valor: 2890 },
  sedex: { nome: "SEDEX", prazo: "2 a 4 dias úteis", valor: 4590 },
};

/** Cupons de demonstração. Regras reais dependem do cliente. */
export const CUPONS: Record<string, { descricao: string; valor: number }> = {
  BEMVINDO: { descricao: "R$ 20 de desconto", valor: 2000 },
};

export interface Totais {
  subtotal: number;
  frete: number;
  desconto: number;
  total: number;
  juros?: number;
}

export function calcularTotais(
  produtos: Pick<Produto, "preco" | "precoPix">[],
  pagamento: Pagamento,
  envio: FormaEnvio,
  cupom?: string,
): Totais {
  const subtotal = produtos.reduce((n, p) => n + (pagamento === "pix" ? p.precoPix : p.preco), 0);
  const frete = produtos.length ? FRETES[envio].valor : 0;
  const desconto = Math.min(cupom ? (CUPONS[cupom]?.valor ?? 0) : 0, subtotal);
  return { subtotal, frete, desconto, total: subtotal + frete - desconto };
}

export interface Pedido {
  id: string;
  criadoEm: string;
  pagamento: Pagamento;
  envio: FormaEnvio;
  parcelas?: number;
  cupom?: string;
  itens: { slug: string; nome: string; valor: number }[];
  totais: Totais;
  contato: { email: string; nome: string };
  endereco: string;
  /** Pix aguarda pagamento; cartão aprova na hora (simulação). */
  status: "aguardando-pagamento" | "pago";
}

export function gerarIdPedido(): string {
  const aleatorio = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `SH${Date.now().toString(36).toUpperCase().slice(-5)}${aleatorio}`;
}

/** Soma as parcelas pré-calculadas dos produtos do carrinho. */
export function somarParcelas(produtos: Pick<Produto, "parcelas">[]): ParcelaProduto[] {
  if (produtos.length === 0) return [];
  return produtos[0].parcelas.map((parcela) => ({
    quantidade: parcela.quantidade,
    valor: produtos.reduce((total, produto) => total + (produto.parcelas.find((item) => item.quantidade === parcela.quantidade)?.valor ?? 0), 0),
    taxaJuros: parcela.taxaJuros,
  }));
}
