import { z } from "zod";

export const emailContaSchema = z.string().trim().email().max(254).transform((email) => email.toLowerCase());
export const codigoContaSchema = z.string().regex(/^\d{6}$/, "O código precisa ter 6 números.");

export const usuarioContaSchema = z.object({
  id: z.string().min(1),
  email: emailContaSchema,
  nome: z.string().max(160).default(""),
}).strict();

export const enderecoContaSchema = z.object({
  id: z.string().min(1).max(120),
  apelido: z.string().trim().min(1).max(80),
  cep: z.string().trim().regex(/^\d{5}-?\d{3}$/),
  rua: z.string().trim().min(1).max(160),
  numero: z.string().trim().min(1).max(32),
  complemento: z.string().trim().max(120).optional().default(""),
  bairro: z.string().trim().min(1).max(120),
  cidade: z.string().trim().min(1).max(120),
  uf: z.string().trim().length(2).transform((uf) => uf.toUpperCase()),
}).strict();

export const enderecoEntradaSchema = enderecoContaSchema.omit({ id: true });
export const perfilEntradaSchema = z.object({ nome: z.string().trim().min(1).max(160) }).strict();

export const dadosLegadosContaSchema = z.object({
  usuario: z.object({ email: emailContaSchema, nome: z.string().max(160).default("") }).strict().nullable().default(null),
  enderecos: z.array(enderecoContaSchema).max(100).default([]),
  salvos: z.array(z.string().min(1).max(160)).max(1000).default([]),
  alertas: z.record(z.string().min(1).max(160), emailContaSchema).default({}),
}).strict();

export const respostaCodigoSchema = z.object({
  challengeId: z.string().min(1),
  expiresInSeconds: z.number().int().positive(),
  resendAfterSeconds: z.number().int().nonnegative(),
}).strict();

export const sessaoContaSchema = z.object({
  usuario: usuarioContaSchema.nullable(),
}).strict();

export const resumoContaSchema = z.object({
  usuario: usuarioContaSchema,
  enderecos: z.array(enderecoContaSchema),
  salvos: z.array(z.string()),
  alertas: z.record(z.string(), emailContaSchema),
}).strict();

export const alertaVisitanteSchema = z.object({
  slug: z.string().min(1).max(160),
  email: emailContaSchema,
}).strict();

export type UsuarioConta = z.infer<typeof usuarioContaSchema>;
export type EnderecoConta = z.infer<typeof enderecoContaSchema>;
export type DadosLegadosConta = z.infer<typeof dadosLegadosContaSchema>;
export type ResumoConta = z.infer<typeof resumoContaSchema>;

export interface ErroContaResposta {
  erro: string;
  codigo: string;
  retryAfterSeconds?: number;
}
