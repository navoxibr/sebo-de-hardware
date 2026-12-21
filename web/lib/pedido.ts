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
export type MotivoDisputa = "item_diferente" | "defeito_nao_declarado" | "item_faltando" | "avaria_no_transporte" | "nao_recebido";
export type EstadoDisputa = "aberta" | "em_analise" | "aguardando_resposta" | "decidida" | (string & {});
export type ResultadoDisputa = "reembolso_integral" | "reembolso_parcial" | "sem_reembolso";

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

export interface ResultadoDetalheDisputa {
  decisao: ResultadoDisputa;
  resumo: string;
  decididaEm: string;
  valores: {
    reembolsoComprador: number;
    freteRetorno: number;
    custoAnalise: number;
    repasseVendedor: number;
  };
}

export interface DisputaPedido {
  estado: EstadoDisputa;
  criadaEm: string;
  motivo: MotivoDisputa;
  descricao: string;
  anexos: AnexoDisputa[];
  proximoPasso?: string;
  resultado?: ResultadoDetalheDisputa;
}

export interface RepasseDisputa {
  estado: "bloqueado" | "liberado" | "reembolsado";
  motivo: string;
  proximoPasso: string;
  valorRetido: number;
}

export interface AcompanhamentoPedido {
  estado: EstadoPedido;
  historico: EventoPedido[];
  rastreio?: RastreioPedido;
  prazoContestacaoAte?: string | null;
  podeConfirmarRecebimento?: boolean;
  podeAbrirDisputa?: boolean;
  valorRetido?: number;
  disputa?: DisputaPedido;
}

export const LIMITES_DISPUTA = {
  maxArquivos: 5,
  maxBytesPorArquivo: 50 * 1024 * 1024,
  maxDescricao: 2000,
  tiposPermitidos: ["image/jpeg", "image/png", "image/webp", "video/mp4"],
} as const;

export const MOTIVOS_DISPUTA: { valor: MotivoDisputa; rotulo: string }[] = [
  { valor: "item_diferente", rotulo: "Item diferente do anúncio" },
  { valor: "defeito_nao_declarado", rotulo: "Defeito não declarado" },
  { valor: "item_faltando", rotulo: "Item faltando" },
  { valor: "avaria_no_transporte", rotulo: "Avaria no transporte" },
  { valor: "nao_recebido", rotulo: "Não recebi o pedido" },
];

export const ROTULOS_ESTADO_DISPUTA: Record<string, string> = {
  aberta: "Aberta",
  em_analise: "Em análise",
  aguardando_resposta: "Aguardando resposta",
  decidida: "Decidida",
};

export const ROTULOS_RESULTADO_DISPUTA: Record<ResultadoDisputa, string> = {
  reembolso_integral: "Reembolso integral ao comprador",
  reembolso_parcial: "Reembolso parcial ao comprador",
  sem_reembolso: "Sem reembolso ao comprador",
};

export function rotuloMotivoDisputa(motivo: MotivoDisputa): string {
  return MOTIVOS_DISPUTA.find((opcao) => opcao.valor === motivo)?.rotulo ?? "Motivo informado na disputa";
}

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

export function validarEvidenciasPorMotivo(
  motivo: MotivoDisputa,
  anexos: readonly Pick<AnexoDisputa, "tipo">[],
): string | undefined {
  const fotos = anexos.filter((anexo) => ["image/jpeg", "image/png", "image/webp"].includes(anexo.tipo));
  const videos = anexos.filter((anexo) => anexo.tipo === "video/mp4");
  if (motivo === "item_diferente") {
    if (videos.length === 0) return "Envie um vídeo MP4 contínuo da abertura da embalagem.";
    if (videos.length > 1) return "Envie um único vídeo contínuo da abertura da embalagem.";
  }
  if (motivo === "defeito_nao_declarado" && anexos.length === 0) {
    return "Envie ao menos uma foto ou um vídeo que mostre o defeito.";
  }
  if (motivo === "item_faltando" && fotos.length < 2) {
    return "Envie duas fotos: uma da embalagem e outra do conteúdo recebido.";
  }
  if (motivo === "avaria_no_transporte" && fotos.length < 2) {
    return "Envie duas fotos: uma da embalagem e outra do item avariado.";
  }
  return undefined;
}

export async function validarConteudoAnexoDisputa(arquivo: Pick<File, "type" | "slice">): Promise<string | undefined> {
  const bytes = new Uint8Array(await arquivo.slice(0, 12).arrayBuffer());
  const ascii = (inicio: number, fim: number) => String.fromCharCode(...bytes.slice(inicio, fim));
  const valido = arquivo.type === "image/jpeg"
    ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : arquivo.type === "image/png"
      ? [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, indice) => bytes[indice] === byte)
      : arquivo.type === "image/webp"
        ? ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP"
        : arquivo.type === "video/mp4"
          ? ascii(4, 8) === "ftyp"
          : false;
  return valido ? undefined : "O arquivo não corresponde ao formato escolhido. Selecione outro arquivo.";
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
