import { z } from "zod";
import type { EventoPedido, EstadoDisputa, MotivoDisputa } from "@/lib/pedido";
import type { Regras } from "@/lib/api/regras";
import type { PapelEquipe, PermissaoEquipe } from "@/lib/equipe/permissoes";

export { PERMISSOES_EQUIPE } from "@/lib/equipe/permissoes";
export type { PapelEquipe, PermissaoEquipe } from "@/lib/equipe/permissoes";

export interface SessaoEquipe {
  id: string;
  nome: string;
  papel: PapelEquipe;
  permissoes: PermissaoEquipe[];
  expiraEm: number;
}

export type EstadoAnuncioEquipe = "em_revisao" | "aprovado" | "reprovado" | "suspenso";
export type AcaoModeracao = "aprovar" | "reprovar" | "suspender";

export interface RegistroDecisaoEquipe {
  acao: string;
  motivo: string;
  decididaEm: string;
  decididaPor: string;
}

export interface AnuncioEquipe {
  id: string;
  titulo: string;
  categoria: string;
  condicao: string;
  vendedor: string;
  motivoRevisao: string;
  descricao: string;
  enviadoEm: string;
  estado: EstadoAnuncioEquipe;
  decisoes: RegistroDecisaoEquipe[];
}

export type EstadoDenunciaEquipe = "aberta" | "confirmada" | "arquivada";
export type AcaoDenuncia = "confirmar" | "arquivar";

export interface DenunciaEquipe {
  id: string;
  anuncioId: string;
  anuncioTitulo: string;
  vendedor: string;
  denunciante: string;
  motivo: string;
  relato: string;
  enviadaEm: string;
  estado: EstadoDenunciaEquipe;
  decisoes: RegistroDecisaoEquipe[];
}

export interface MensagemTicketEquipe {
  id: string;
  autor: "comprador" | "vendedor" | "equipe";
  canal: "plataforma" | "email";
  nome: string;
  enviadaEm: string;
  texto: string;
}

export type TipoSinalRiscoEquipe =
  | "serial_repetido"
  | "preco_fora_curva"
  | "foto_duplicada"
  | "contato_fora_plataforma"
  | "conta_nova_valor_alto"
  | "avaliacao_suspeita";

export type EstadoSinalRiscoEquipe = "pendente" | "revisado";

export interface SinalRiscoEquipe {
  id: string;
  anuncioId: string;
  anuncioTitulo: string;
  vendedor: string;
  tipo: TipoSinalRiscoEquipe;
  explicacao: string;
  prioridade: number;
  recebidoEm: string;
  estado: EstadoSinalRiscoEquipe;
}

export type EstadoTicketEquipe = "aberto" | "em_atendimento" | "aguardando_cliente" | "resolvido";

export interface TicketEquipe {
  id: string;
  assunto: string;
  solicitante: string;
  responsavel: string | null;
  disputaId: string | null;
  estado: EstadoTicketEquipe;
  criadoEm: string;
  mensagens: MensagemTicketEquipe[];
  historico: RegistroDecisaoEquipe[];
}

export interface FiltroTicketsEquipe {
  q: string;
  estado: EstadoTicketEquipe | "todos";
  responsavel: string;
  disputa: "todos" | "com_disputa" | "sem_disputa";
  pagina: number;
}

export interface AtualizacaoTicketEquipe {
  estado: EstadoTicketEquipe;
  responsavel: string | null;
}

export interface DisputaEquipe {
  id: string;
  pedidoId: string;
  comprador: string;
  vendedor: string;
  item: string;
  criadaEm: string;
  estado: EstadoDisputa;
  motivo: MotivoDisputa;
  descricao: string;
  valorPedido: number;
  valorRetido: number;
  historico: EventoPedido[];
  mensagens: MensagemTicketEquipe[];
  decisao?: {
    resultado: "reembolso_integral" | "reembolso_parcial" | "sem_reembolso";
    reembolso: number;
    motivo: string;
    decididaEm: string;
    decididaPor: string;
  };
}

export interface CupomEquipe {
  id: string;
  codigo: string;
  percentual: number;
  minimoCentavos: number;
  ativo: boolean;
  versao: number;
}

export interface ConfiguracoesNegocioEquipe {
  reservaMinutos: number | null;
  validadePropostaDias: number | null;
  rodadasProposta: number | null;
  pisoPropostaPercentual: number | null;
  prazoPostagemDias: number | null;
  liberacaoAutomaticaDias: number | null;
  custoAnaliseDisputaCentavos: number | null;
}

export interface HistoricoConfiguracaoEquipe {
  id: string;
  campo: string;
  antes: string;
  depois: string;
  motivo: string;
  alteradoEm: string;
  alteradoPor: string;
}

export interface ConfiguracaoEquipe {
  regras: Regras;
  cupons: CupomEquipe[];
  configuracoesNegocio: ConfiguracoesNegocioEquipe;
  publicacaoPagaHabilitada: false;
  historicoAlteracoes: HistoricoConfiguracaoEquipe[];
  versao: number;
  atualizadaEm: string;
  atualizadaPor: string;
}

export const periodosMetricasEquipe = ["7d", "30d", "90d"] as const;
export type PeriodoMetricasEquipe = (typeof periodosMetricasEquipe)[number];

export interface IndicadorMetricaEquipe {
  id: string;
  nome: string;
  valor: null;
  unidade: string;
  definicao: string;
}

export interface MetricasEquipe {
  periodo: PeriodoMetricasEquipe;
  dadosDisponiveis: false;
  comparacaoDisponivel: false;
  indicadores: IndicadorMetricaEquipe[];
}

export interface DestaquesEquipe {
  publicacaoPagaHabilitada: false;
  campanhas: [];
  espacos: { id: string; nome: string; local: string }[];
  estados: { valor: "agendado" | "ativo" | "encerrado"; rotulo: string; definicao: string }[];
}

export const motivoDecisaoSchema = z.string().trim().min(10, "Explique o motivo em pelo menos 10 caracteres.").max(500, "O motivo pode ter até 500 caracteres.");

export const filtroEquipeSchema = z.object({
  q: z.string().trim().max(120).default(""),
  estado: z.string().trim().max(40).default("todos"),
  pagina: z.coerce.number().int().min(1).default(1),
});

export const filtroSinaisEquipeSchema = z.object({
  q: z.string().trim().max(120).default(""),
  tipo: z.enum(["todos", "serial_repetido", "preco_fora_curva", "foto_duplicada", "contato_fora_plataforma", "conta_nova_valor_alto", "avaliacao_suspeita"]).default("todos"),
  estado: z.enum(["todos", "pendente", "revisado"]).default("pendente"),
  pagina: z.coerce.number().int().min(1).default(1),
});

export const filtroTicketsEquipeSchema = z.object({
  q: z.string().trim().max(120).default(""),
  estado: z.enum(["todos", "aberto", "em_atendimento", "aguardando_cliente", "resolvido"]).default("todos"),
  responsavel: z.string().trim().max(80).default("todos"),
  disputa: z.enum(["todos", "com_disputa", "sem_disputa"]).default("todos"),
  pagina: z.coerce.number().int().min(1).default(1),
});

export const atualizacaoTicketEquipeSchema = z.object({
  estado: z.enum(["aberto", "em_atendimento", "aguardando_cliente", "resolvido"]),
  responsavel: z.string().trim().max(80).nullable(),
});

export const decisaoAnuncioSchema = z.object({
  acao: z.enum(["aprovar", "reprovar", "suspender"]),
  motivo: motivoDecisaoSchema,
});

export const decisaoDenunciaSchema = z.object({
  acao: z.enum(["confirmar", "arquivar"]),
  motivo: motivoDecisaoSchema,
});

export const decisaoDisputaSchema = z.object({
  resultado: z.enum(["reembolso_integral", "reembolso_parcial", "sem_reembolso"]),
  valorReembolsoCentavos: z.number().int().positive().optional(),
  motivo: motivoDecisaoSchema,
}).superRefine((valor, contexto) => {
  if (valor.resultado === "reembolso_parcial" && valor.valorReembolsoCentavos === undefined) {
    contexto.addIssue({ code: "custom", path: ["valorReembolsoCentavos"], message: "Informe o valor do reembolso parcial." });
  }
  if (valor.resultado !== "reembolso_parcial" && valor.valorReembolsoCentavos !== undefined) {
    contexto.addIssue({ code: "custom", path: ["valorReembolsoCentavos"], message: "O valor só se aplica ao reembolso parcial." });
  }
});

const regraSchema = z.object({
  descontoPix: z.number().min(0).max(0.5),
  parcelas: z.array(z.object({ quantidade: z.number().int().min(1).max(12), taxaJuros: z.number().min(0).max(2) })).min(1).max(12),
  prazoContestacaoDias: z.number().int().min(1).max(30),
  meiosPagamento: z.array(z.enum(["pix", "cartao", "boleto"])).min(1),
  expiracaoPixHoras: z.number().min(0.5).max(24),
  vencimentoBoletoDiasUteis: z.number().int().min(1).max(10),
});

const cupomSchema = z.object({
  id: z.string().min(1),
  codigo: z.string().trim().min(3).max(24).regex(/^[A-Z0-9-]+$/, "Use letras, números e hífen."),
  percentual: z.number().min(0).max(80),
  minimoCentavos: z.number().int().min(0).max(100_000_000),
  ativo: z.boolean(),
  versao: z.number().int().min(1),
});

export const atualizarConfiguracaoSchema = z.object({
  versaoEsperada: z.number().int().positive(),
  regras: regraSchema,
  cupons: z.array(cupomSchema).min(1).max(20),
  motivo: motivoDecisaoSchema,
});

const configuracoesNegocioSchema = z.object({
  reservaMinutos: z.number().int().min(5).max(10_080).nullable(),
  validadePropostaDias: z.number().int().min(1).max(30).nullable(),
  rodadasProposta: z.number().int().min(1).max(5).nullable(),
  pisoPropostaPercentual: z.number().int().min(50).max(95).nullable(),
  prazoPostagemDias: z.number().int().min(1).max(30).nullable(),
  liberacaoAutomaticaDias: z.number().int().min(1).max(30).nullable(),
  custoAnaliseDisputaCentavos: z.number().int().min(0).max(1_000_000).nullable(),
});

export const atualizarConfiguracoesNegocioSchema = z.object({
  versaoEsperada: z.number().int().positive(),
  configuracoesNegocio: configuracoesNegocioSchema,
  motivo: motivoDecisaoSchema,
});

export const periodoMetricasEquipeSchema = z.enum(periodosMetricasEquipe);

export type FiltroEquipe = z.infer<typeof filtroEquipeSchema>;
export type FiltroSinaisEquipe = z.infer<typeof filtroSinaisEquipeSchema>;
export type FiltroTickets = z.infer<typeof filtroTicketsEquipeSchema>;
export type AtualizacaoTicket = z.infer<typeof atualizacaoTicketEquipeSchema>;
export type DecisaoAnuncio = z.infer<typeof decisaoAnuncioSchema>;
export type DecisaoDenuncia = z.infer<typeof decisaoDenunciaSchema>;
export type DecisaoDisputa = z.infer<typeof decisaoDisputaSchema>;
export type AtualizacaoConfiguracao = z.infer<typeof atualizarConfiguracaoSchema>;
export type AtualizacaoConfiguracoesNegocio = z.infer<typeof atualizarConfiguracoesNegocioSchema>;

export interface PaginaEquipe<T> {
  itens: T[];
  total: number;
  pagina: number;
  paginas: number;
  porPagina: number;
}

export interface ErroEquipeResposta {
  erro: string;
  codigo: string;
}
