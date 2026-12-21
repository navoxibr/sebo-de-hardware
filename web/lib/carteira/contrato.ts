import { z } from "zod";

export const chavePixRespostaSchema = z.discriminatedUnion("estado", [
  z.object({
    estado: z.literal("ativa"),
    chavePix: z.object({ tipo: z.literal("cpf"), mascarada: z.string().min(1).max(40) }).strict(),
  }).strict(),
  z.object({
    estado: z.literal("confirmacao_pendente"),
    desafioId: z.string().min(1).max(160),
  }).strict(),
]);

export const confirmarChavePixEntradaSchema = z.object({
  desafioId: z.string().min(1).max(160),
  codigo: z.string().regex(/^\d{6}$/, "O código precisa ter 6 números."),
}).strict();

export const saqueEntradaSchema = z.object({
  valor: z.number().int().positive().max(1_000_000_000),
}).strict();

export const saqueRespostaSchema = z.object({
  id: z.string().min(1).max(160),
  valor: z.number().int().positive(),
  status: z.enum(["em_processamento", "pago", "falhou"]),
  criadoEm: z.string().datetime(),
}).strict();

export const carteiraRespostaSchema = z.object({
  dadosDemonstracao: z.boolean(),
  verificacao: z.object({
    status: z.enum(["pendente", "em_analise", "aprovado", "reprovado"]),
    motivo: z.string().max(500).nullable(),
    cpfVerificado: z.boolean(),
  }).strict(),
  chavePix: z.object({ tipo: z.literal("cpf"), mascarada: z.string().min(1).max(40) }).strict().nullable(),
  saldos: z.object({
    disponivel: z.number().int().nonnegative(),
    aLiberar: z.number().int().nonnegative(),
    previsaoLiberacao: z.string().datetime().nullable(),
    bloqueadoPorDisputa: z.number().int().nonnegative(),
    disputaAberta: z.boolean(),
    sacado: z.number().int().nonnegative(),
  }).strict(),
  lancamentos: z.array(z.object({
    id: z.string().min(1).max(160),
    data: z.string().datetime(),
    descricao: z.string().min(1).max(180),
    tipo: z.enum(["venda", "taxa", "saque", "ajuste"]),
    status: z.enum(["em_analise", "concluido", "bloqueado", "devolvido", "em_processamento", "pago", "falhou"]),
    valor: z.number().int(),
    disputaId: z.string().min(1).max(160).nullable(),
    composicao: z.object({
      preco: z.number().int().nonnegative(),
      comissao: z.number().int(),
      taxaPix: z.number().int(),
      liquido: z.number().int(),
    }).strict().nullable(),
  }).strict()),
  pagina: z.number().int().positive(),
  totalPaginas: z.number().int().positive(),
  totalItens: z.number().int().nonnegative(),
  itensPorPagina: z.number().int().positive(),
}).strict();

export type CarteiraResposta = z.infer<typeof carteiraRespostaSchema>;
export type LancamentoCarteira = CarteiraResposta["lancamentos"][number];
export type ChavePixResposta = z.infer<typeof chavePixRespostaSchema>;
export type SaqueResposta = z.infer<typeof saqueRespostaSchema>;
