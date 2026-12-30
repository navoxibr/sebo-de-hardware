import { z } from "zod";
import { cpfValido } from "@/lib/validacao";

export const emailContaSchema = z.string().trim().email().max(254).transform((email) => email.toLowerCase());
export const codigoContaSchema = z.string().regex(/^\d{6}$/, "O código precisa ter 6 números.");

export const usuarioContaSchema = z.object({
  id: z.string().min(1),
  email: emailContaSchema,
  nome: z.string().max(160).default(""),
  cpf: z.string().optional(),
  /** O CPF já está no cadastro e volta mascarado; trocar, só pelo suporte. */
  cpfCadastrado: z.boolean().optional(),
  cpfVerificado: z.boolean().optional(),
  modoVendedor: z.boolean().optional(),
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
export const cpfContaSchema = z.string()
  .transform((cpf) => cpf.replace(/\D/g, ""))
  .refine(cpfValido, "Digite um CPF válido.");

export const perfilEntradaSchema = z.object({
  nome: z.string().trim().min(1).max(160).optional(),
  cpf: cpfContaSchema.optional(),
  modoVendedor: z.boolean().optional(),
}).strict().refine((dados) => dados.nome !== undefined || dados.cpf !== undefined || dados.modoVendedor !== undefined, {
  message: "Informe ao menos um dado para atualizar.",
});

export const cadastroContaSchema = z.object({
  nome: z.string().trim().max(160).refine((nome) => nome.split(/\s+/).length >= 2, "Digite nome e sobrenome."),
  cpf: cpfContaSchema,
}).strict();

export const STATUS_VERIFICACAO = ["pendente", "em_analise", "aprovado", "reprovado"] as const;
export const tipoDocumentoVerificacaoSchema = z.enum(["documento", "selfie"]);
export type StatusVerificacao = (typeof STATUS_VERIFICACAO)[number];
export type TipoDocumentoVerificacao = z.infer<typeof tipoDocumentoVerificacaoSchema>;
export const verificacaoContaSchema = z.object({
  status: z.enum(STATUS_VERIFICACAO),
  motivo: z.string().max(500).nullable(),
  documentos: z.object({ documento: z.boolean(), selfie: z.boolean() }).strict(),
  cpfVerificado: z.boolean(),
}).strict();

export const uploadVerificacaoEntradaSchema = z.object({
  tipo: tipoDocumentoVerificacaoSchema,
  contentType: z.enum(["application/pdf", "image/jpeg", "image/png"]),
  tamanho: z.number().int().positive().max(10 * 1024 * 1024),
}).strict().refine((entrada) => entrada.tipo !== "selfie" || entrada.contentType !== "application/pdf", {
  message: "A selfie precisa ser uma imagem JPG ou PNG.",
});

export const uploadVerificacaoRespostaSchema = z.object({
  uploadUrl: z.string().url(),
  arquivoId: z.string().min(1).max(160),
}).strict();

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
