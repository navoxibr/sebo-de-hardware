import { z } from "zod";
import type { EventoPedido, EstadoDisputa, MotivoDisputa } from "@/lib/pedido";
import type { Regras } from "@/lib/api/regras";

export const PERMISSOES_EQUIPE = [
  "anuncios:ler",
  "anuncios:decidir",
  "denuncias:ler",
  "denuncias:decidir",
  "disputas:ler",
  "disputas:decidir",
  "regras:ler",
  "regras:editar",
  "equipe:sair",
] as const;

export type PermissaoEquipe = (typeof PERMISSOES_EQUIPE)[number];

export interface SessaoEquipe {
  id: string;
  nome: string;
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
  nome: string;
  enviadaEm: string;
  texto: string;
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

export interface ConfiguracaoEquipe {
  regras: Regras;
  cupons: CupomEquipe[];
  versao: number;
  atualizadaEm: string;
  atualizadaPor: string;
}

export const motivoDecisaoSchema = z.string().trim().min(10, "Explique o motivo em pelo menos 10 caracteres.").max(500, "O motivo pode ter até 500 caracteres.");

export const filtroEquipeSchema = z.object({
  q: z.string().trim().max(120).default(""),
  estado: z.string().trim().max(40).default("todos"),
  pagina: z.coerce.number().int().min(1).default(1),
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

export type FiltroEquipe = z.infer<typeof filtroEquipeSchema>;
export type DecisaoAnuncio = z.infer<typeof decisaoAnuncioSchema>;
export type DecisaoDenuncia = z.infer<typeof decisaoDenunciaSchema>;
export type DecisaoDisputa = z.infer<typeof decisaoDisputaSchema>;
export type AtualizacaoConfiguracao = z.infer<typeof atualizarConfiguracaoSchema>;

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
