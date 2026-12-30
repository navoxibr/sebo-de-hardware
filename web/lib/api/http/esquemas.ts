import { z } from "zod";

const valorMetadata = z.record(z.string(), z.unknown()).nullable().optional();

const imagemApi = z.object({ url: z.string().url() }).passthrough();

const categoriaApi = z.object({
  id: z.string().optional(),
  name: z.string().optional(),
  handle: z.string().optional(),
}).passthrough();

const valorAtributoApi = z.object({
  name: z.string().optional(),
  value: z.unknown().optional(),
  attribute: z.object({
    name: z.string().optional(),
    handle: z.string().optional(),
  }).passthrough().optional(),
}).passthrough();

const atributoEscopadoApi = z.object({
  name: z.string().optional(),
  handle: z.string().optional(),
  values: z.array(z.object({ name: z.string().optional(), handle: z.string().optional() }).passthrough()).optional(),
}).passthrough();

export const produtoApiSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  handle: z.string().min(1),
  subtitle: z.string().nullable().optional(),
  status: z.string().optional(),
  thumbnail: z.string().url().nullable().optional(),
  images: z.array(imagemApi).optional(),
  categories: z.array(categoriaApi).optional(),
  variants: z.array(z.object({ id: z.string(), title: z.string().optional(), offer_id: z.string().optional() }).passthrough()).optional(),
  product_attribute_values: z.array(valorAtributoApi).optional(),
  scoped_attributes: z.array(atributoEscopadoApi).optional(),
  metadata: valorMetadata,
  created_at: z.string().optional(),
}).passthrough();

export const respostaProdutosApiSchema = z.object({
  products: z.array(produtoApiSchema),
  count: z.number().int().nonnegative(),
}).passthrough();

export type ProdutoApi = z.infer<typeof produtoApiSchema>;
