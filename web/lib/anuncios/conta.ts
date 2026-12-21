import { z } from "zod";
import { rascunhoAnuncioSchema } from "./contrato";

export const ESTADOS_ANUNCIO = ["rascunho", "em_revisao", "publicado", "pausado", "reservado", "vendido", "encerrado"] as const;
export type EstadoAnuncio = (typeof ESTADOS_ANUNCIO)[number];

export const fotoAnuncioContaSchema = z.object({
  id: z.string().min(1).max(160),
  nome: z.string().max(180),
  alt: z.string().max(200),
  tamanho: z.number().int().nonnegative(),
  url: z.string().min(1).max(500),
}).strict();

export const resumoAnuncioContaSchema = z.object({
  id: z.string().min(1).max(160),
  modelo: z.string().min(1).max(160),
  imagem: z.string().min(1).max(500),
  condicao: z.enum(["impecavel", "muito-bom", "bom", "com-marcas"]),
  status: z.enum(ESTADOS_ANUNCIO),
  propostas: z.number().int().nonnegative(),
  atualizadoEm: z.string().date(),
  podeEditar: z.boolean(),
  motivoEdicaoIndisponivel: z.string().max(240).nullable(),
  podePausar: z.boolean(),
  podeRetomar: z.boolean(),
  podeEncerrar: z.boolean(),
}).strict();

export const respostaAnunciosContaSchema = z.object({
  dadosDemonstracao: z.boolean(),
  anuncios: z.array(resumoAnuncioContaSchema),
}).strict();

export const respostaAnuncioDetalheSchema = z.object({
  dadosDemonstracao: z.boolean(),
  anuncio: resumoAnuncioContaSchema,
  rascunho: rascunhoAnuncioSchema,
  fotos: z.array(fotoAnuncioContaSchema),
}).strict();

export const acaoAnuncioContaSchema = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("pausar") }).strict(),
  z.object({ acao: z.literal("retomar") }).strict(),
  z.object({ acao: z.literal("encerrar") }).strict(),
  z.object({ acao: z.literal("editar"), rascunho: rascunhoAnuncioSchema }).strict(),
]);

export type ResumoAnuncioConta = z.infer<typeof resumoAnuncioContaSchema>;
export type RespostaAnunciosConta = z.infer<typeof respostaAnunciosContaSchema>;
export type RespostaAnuncioDetalhe = z.infer<typeof respostaAnuncioDetalheSchema>;
export type AcaoAnuncioConta = z.infer<typeof acaoAnuncioContaSchema>;
