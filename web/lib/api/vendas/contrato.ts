import type { DisputaPedido, RepasseDisputa } from "@/lib/pedido";

export const ESTADOS_VENDA = ["aguardando_pagamento", "pago", "enviado", "entregue", "em_disputa", "concluido", "cancelado"] as const;
export type EstadoVenda = (typeof ESTADOS_VENDA)[number];
export type EstadoCustodia = "pendente" | "retido" | "liberado" | "reembolsado";

export interface FotoEmbalagem {
  id: string;
  nome: string;
  tipo: "image/jpeg" | "image/png" | "image/webp";
  tamanho: number;
}

export interface EnderecoComprador {
  nome: string;
  cep: string;
  rua: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  uf: string;
}

export interface ResumoVenda {
  id: string;
  criadaEm: string;
  estado: EstadoVenda;
  estadoCustodia: EstadoCustodia;
  item: { slug: string; nome: string; imagem: string };
  valor: number;
  proximaAcao: string;
  prazoPostagemAte?: string;
  prazoPostagemAtrasada?: boolean;
  prazoRecebimentoAte?: string;
  explicacao?: string;
}

export interface VendaDetalhe extends ResumoVenda {
  historico: { estado: EstadoVenda; ocorridoEm: string; descricao: string }[];
  fotosEmbalagem: FotoEmbalagem[];
  enderecoComprador?: EnderecoComprador;
  rastreio?: string;
  podeMarcarPostada: boolean;
  motivoCancelamento?: string;
  disputa?: DisputaPedido;
  repasse?: RepasseDisputa;
  demonstracao?: boolean;
}
