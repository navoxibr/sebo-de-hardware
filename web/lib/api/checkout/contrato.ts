import type { Produto } from "@/lib/types";
import type { AcompanhamentoPedido } from "@/lib/pedido";

export type FormaPagamento = "pix" | "cartao" | "boleto";

export interface OpcaoFrete {
  id: string;
  nome: string;
  prazo: string;
  valor: number;
}

export interface GrupoFrete {
  id: string;
  vendedorId: string;
  vendedorNome: string;
  slugs: string[];
  opcoes: OpcaoFrete[];
  selecionada?: string;
}

export interface TotaisCheckout {
  subtotal: number;
  frete: number | null;
  desconto: number;
  total: number | null;
}

export interface OpcaoParcela {
  quantidade: number;
  valor: number;
  taxaJuros: number;
  total: number;
}

export interface CarrinhoSnapshot {
  id: string;
  itens: Produto[];
  subtotal: number;
  disponiveis: string[];
  vendedores: { id: string; nome: string; quantidade: number }[];
}

export interface CotacaoCheckout {
  carrinhoId: string;
  itens: Produto[];
  indisponiveis: Produto[];
  grupos: GrupoFrete[];
  pagamento: FormaPagamento;
  cupom?: { codigo: string; descricao: string };
  promocoesAtivas: boolean;
  meiosDisponiveis: FormaPagamento[];
  cartaoDisponivel: boolean;
  totais: TotaisCheckout;
  parcelas: OpcaoParcela[];
  pronta: boolean;
}

export interface EnderecoCheckout {
  cep: string;
  rua: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  uf: string;
}

export interface EntradaPedido {
  email: string;
  nome: string;
  cpf: string;
  endereco: EnderecoCheckout;
  pagamento: FormaPagamento;
  cupom?: string;
  fretes: Record<string, string>;
  parcela?: number;
  tokenPagamento?: string;
}

export interface ItemPedido {
  slug: string;
  nome: string;
  valor: number;
  vendedorId: string;
  vendedorNome: string;
}

export interface GrupoPedido {
  id: string;
  vendedorId: string;
  vendedorNome: string;
  itens: ItemPedido[];
  frete: number;
  prazoFrete: string;
}

export interface Pedido {
  id: string;
  criadoEm: string;
  demonstracao: boolean;
  pagamento: FormaPagamento;
  statusPagamento: "aguardando" | "pago" | "expirado" | "recusado";
  itens: ItemPedido[];
  grupos: GrupoPedido[];
  totais: TotaisCheckout;
  email: string;
  nome: string;
  endereco: EnderecoCheckout;
  cupom?: string;
  parcelas?: number;
  pix?: { copiaECola: string; qrCode: string; expiraEm: string };
  boleto?: { linhaDigitavel: string; venceEm: string; pdfUrl: string };
  acompanhamento?: AcompanhamentoPedido;
}

export interface ResumoPedido {
  id: string;
  criadoEm: string;
  pagamento: FormaPagamento;
  statusPagamento: Pedido["statusPagamento"];
  itens: ItemPedido[];
  totais: TotaisCheckout;
  vendedores: string[];
  acompanhamento?: AcompanhamentoPedido;
}

export function montarSnapshot(
  id: string,
  itens: Produto[],
  grupos: { id: string; nome: string; itens: Produto[] }[],
): CarrinhoSnapshot {
  return {
    id,
    itens,
    subtotal: itens.filter((item) => item.status === "disponivel").reduce((soma, item) => soma + item.preco, 0),
    disponiveis: itens.filter((item) => item.status === "disponivel").map((item) => item.slug),
    vendedores: grupos.map((grupo) => ({ id: grupo.id, nome: grupo.nome, quantidade: grupo.itens.length })),
  };
}
