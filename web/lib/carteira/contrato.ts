import { z } from "zod";

export const carteiraRespostaSchema = z.object({
  dadosDemonstracao: z.boolean(),
  saldos: z.object({
    disponivel: z.number().int().nonnegative(),
    emAnalise: z.number().int().nonnegative(),
    bloqueadoPorDisputa: z.number().int().nonnegative(),
    disputaAberta: z.boolean(),
  }).strict(),
  lancamentos: z.array(z.object({
    id: z.string().min(1).max(160),
    data: z.string().datetime(),
    descricao: z.string().min(1).max(180),
    tipo: z.enum(["venda", "taxa", "saque", "ajuste"]),
    status: z.enum(["em_analise", "concluido", "bloqueado", "devolvido"]),
    valor: z.number().int(),
    disputaId: z.string().min(1).max(160).nullable(),
  }).strict()),
  pagina: z.number().int().positive(),
  totalPaginas: z.number().int().positive(),
  totalItens: z.number().int().nonnegative(),
  itensPorPagina: z.number().int().positive(),
}).strict();

export type CarteiraResposta = z.infer<typeof carteiraRespostaSchema>;
export type LancamentoCarteira = CarteiraResposta["lancamentos"][number];
