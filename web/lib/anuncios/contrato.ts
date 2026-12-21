import { z } from "zod";
import { esquemaAnuncioEtapa5 } from "@/lib/validacao";

export const fotoAnuncioSchema = esquemaAnuncioEtapa5.shape.fotos.element;
export type FotoAnuncioRascunho = z.infer<typeof fotoAnuncioSchema>;

export const rascunhoAnuncioSchema = z.object({
  categoria: z.enum(["placas-de-video", "processadores", "memorias", "armazenamento", "fontes", "placas-mae", "gabinetes", "perifericos"]).optional(),
  marca: z.string().max(80).optional(),
  modelo: z.string().max(140).optional(),
  condicao: z.enum(["impecavel", "muito-bom", "bom", "com-marcas"]).optional(),
  modeloSlug: z.string().max(160).optional(),
  defeitos: z.string().max(1000).optional(),
  reparos: z.string().max(1000).optional(),
  usadaEmMineracao: z.boolean().optional(),
  temNotaFiscal: z.boolean().optional(),
  temCaixa: z.boolean().optional(),
  acessorios: z.array(z.string().max(80)).max(20).optional(),
  gpuDeviceId: z.string().max(32).optional(),
  gpuBiosVerificada: z.boolean().optional(),
  aceitaPropostas: z.boolean().optional(),
  etiqueta: z.array(z.object({ rotulo: z.string().max(40), valor: z.string().max(80) }).strict()).length(3).optional(),
  testes: z.array(z.object({ nome: z.string().max(80), resultado: z.enum(["", "aprovado", "atencao"]), detalhe: z.string().max(240) }).strict()).max(10).optional(),
  fotos: z.array(fotoAnuncioSchema).max(8).optional(),
  preco: z.number().min(0).max(1_000_000).optional(),
  precoNovo: z.number().min(0).max(1_000_000).optional(),
  pesoKg: z.number().min(0).max(50).optional(),
  larguraCm: z.number().min(0).max(200).optional(),
  alturaCm: z.number().min(0).max(200).optional(),
  profundidadeCm: z.number().min(0).max(200).optional(),
  atualizadoEm: z.string().datetime().optional(),
}).strict();

export type RascunhoAnuncio = z.infer<typeof rascunhoAnuncioSchema>;

export const resultadoPublicacaoSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["publicado", "em_revisao"]),
  mensagem: z.string().min(1).max(300),
}).strict();
