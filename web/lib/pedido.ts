export const ROTULOS_ESTADO_PEDIDO: Record<string, string> = {
  aguardando_pagamento: "Aguardando pagamento",
  pago: "Pago",
  enviado: "Enviado",
  entregue: "Entregue",
  em_disputa: "Em disputa",
  concluido: "Concluído",
  cancelado: "Cancelado",
  reembolsado: "Reembolsado",
};

export type EstadoPedido = keyof typeof ROTULOS_ESTADO_PEDIDO | (string & {});
export type MotivoDisputa = "produto_com_defeito" | "diferente_do_anunciado" | "pedido_incompleto" | "outro";

export interface EventoPedido {
  estado: EstadoPedido;
  ocorridoEm: string;
  motivo?: string;
}

export interface RastreioPedido {
  codigo: string;
  transportadora: string;
  url: string;
}

export interface AnexoDisputa {
  id: string;
  nome: string;
  tipo: string;
  tamanho: number;
}

export interface AcompanhamentoPedido {
  estado: EstadoPedido;
  historico: EventoPedido[];
  rastreio?: RastreioPedido;
  prazoContestacaoAte?: string | null;
  podeConfirmarRecebimento?: boolean;
  podeAbrirDisputa?: boolean;
  valorRetido?: number;
  disputa?: {
    criadaEm: string;
    motivo: MotivoDisputa;
    descricao: string;
    anexos: AnexoDisputa[];
  };
}

export const LIMITES_DISPUTA = {
  maxArquivos: 5,
  maxBytesPorArquivo: 50 * 1024 * 1024,
  maxDescricao: 2000,
  tiposPermitidos: ["image/jpeg", "image/png", "image/webp", "video/mp4"],
} as const;

export const MOTIVOS_DISPUTA: { valor: MotivoDisputa; rotulo: string }[] = [
  { valor: "produto_com_defeito", rotulo: "Produto com defeito" },
  { valor: "diferente_do_anunciado", rotulo: "Produto diferente do anunciado" },
  { valor: "pedido_incompleto", rotulo: "Pedido incompleto" },
  { valor: "outro", rotulo: "Outro motivo" },
];

export function estadoInicialPedido(statusPagamento: string): EstadoPedido {
  if (statusPagamento === "pago") return "pago";
  if (statusPagamento === "expirado" || statusPagamento === "recusado") return "cancelado";
  return "aguardando_pagamento";
}

export function estadoPedidoRotulo(estado: string): string {
  return ROTULOS_ESTADO_PEDIDO[estado] ?? "Atualização do pedido";
}

export function urlRastreioSegura(valor: string | undefined): string | undefined {
  if (!valor) return undefined;
  try {
    const url = new URL(valor);
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function prazoContestacaoAberto(pedido: { acompanhamento?: AcompanhamentoPedido }, agora = Date.now()): boolean {
  const acompanhamento = pedido.acompanhamento;
  const prazo = acompanhamento?.prazoContestacaoAte;
  return acompanhamento?.estado === "entregue" && Boolean(prazo) && Number.isFinite(Date.parse(prazo!)) && Date.parse(prazo!) > agora;
}

export function podeConfirmarRecebimento(pedido: { acompanhamento?: AcompanhamentoPedido }): boolean {
  return pedido.acompanhamento?.estado === "entregue" && pedido.acompanhamento.podeConfirmarRecebimento !== false;
}

export function podeAbrirDisputa(pedido: { acompanhamento?: AcompanhamentoPedido }, agora = Date.now()): boolean {
  return prazoContestacaoAberto(pedido, agora) && pedido.acompanhamento?.podeAbrirDisputa !== false;
}

export function validarAnexoDisputa(arquivo: Pick<File, "name" | "type" | "size">): string | undefined {
  if (!LIMITES_DISPUTA.tiposPermitidos.includes(arquivo.type as (typeof LIMITES_DISPUTA.tiposPermitidos)[number])) {
    return "Envie uma foto JPEG, PNG ou WebP, ou um vídeo MP4.";
  }
  if (arquivo.size <= 0) return "O arquivo está vazio. Escolha outro arquivo.";
  if (arquivo.size > LIMITES_DISPUTA.maxBytesPorArquivo) return "Cada arquivo pode ter até 50 MB.";
  if (arquivo.name.length > 180) return "O nome do arquivo é muito longo.";
  return undefined;
}

export function eventosDoPedido(pedido: {
  criadoEm: string;
  statusPagamento: string;
  acompanhamento?: AcompanhamentoPedido;
}): EventoPedido[] {
  const acompanhamento = pedido.acompanhamento;
  if (acompanhamento?.historico.length) {
    const eventos = [...acompanhamento.historico];
    if (!eventos.some((evento) => evento.estado === acompanhamento.estado)) {
      eventos.push({ estado: acompanhamento.estado, ocorridoEm: eventos.at(-1)?.ocorridoEm ?? pedido.criadoEm });
    }
    return eventos;
  }
  return [{ estado: estadoInicialPedido(pedido.statusPagamento), ocorridoEm: pedido.criadoEm }];
}
