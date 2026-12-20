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

const vendedorApiSchema = z.object({
  id: z.string().optional(),
  name: z.string().optional(),
  handle: z.string().optional(),
  logo: z.string().url().nullable().optional(),
  public_profile: z.object({
    nickname: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    person_type: z.enum(["pf", "pj"]).optional(),
    account_created_at: z.string().optional(),
  }).passthrough().optional(),
}).passthrough();

const precoApiSchema = z.object({
  amount: z.union([z.number(), z.string()]),
  currency_code: z.string(),
}).passthrough();

const precoCalculadoApiSchema = z.object({
  calculated_amount: z.union([z.number(), z.string()]).optional(),
  calculated_amount_without_tax: z.union([z.number(), z.string()]).optional(),
  currency_code: z.string().optional(),
}).passthrough().nullable().optional();

export const ofertaApiSchema = z.object({
  id: z.string().min(1),
  product_id: z.string().min(1),
  seller_id: z.string().optional(),
  variant_id: z.string().optional(),
  sku: z.string().nullable().optional(),
  created_at: z.string().optional(),
  condition: z.object({ code: z.string().optional(), label: z.string().optional() }).passthrough().nullable().optional(),
  seller: vendedorApiSchema.nullable().optional(),
  product_variant: z.object({ id: z.string().optional(), title: z.string().optional(), sku: z.string().nullable().optional() }).passthrough().nullable().optional(),
  prices: z.array(precoApiSchema).optional(),
  calculated_price: precoCalculadoApiSchema,
  inventory_quantity: z.number().optional(),
  in_stock: z.boolean().optional(),
  inventory_item_link: z.array(z.object({
    inventory_item: z.object({
      location_levels: z.array(z.object({
        stocked_quantity: z.number().optional(),
        reserved_quantity: z.number().optional(),
      }).passthrough()).optional(),
    }).passthrough().optional(),
  }).passthrough()).optional(),
  metadata: valorMetadata,
}).passthrough();

export const respostaOfertasApiSchema = z.object({
  offers: z.array(ofertaApiSchema),
  count: z.number().int().nonnegative(),
}).passthrough();

export const respostaCategoriasApiSchema = z.object({
  product_categories: z.array(categoriaApi),
  count: z.number().int().nonnegative(),
}).passthrough();

export const respostaRegrasApiSchema = z.object({
  rules: z.object({
    pix_discount_rate: z.number().min(0).max(1),
    installments: z.array(z.object({
      count: z.number().int().min(1).max(12),
      interest_rate: z.number().min(0).max(5),
    }).passthrough()).min(1).max(12).refine(
      (parcelas) => new Set(parcelas.map((parcela) => parcela.count)).size === parcelas.length,
      "A quantidade de parcelas não pode se repetir.",
    ),
    receiving_dispute_window_days: z.number().int().min(1).max(30),
    payment_methods: z.array(z.enum(["pix", "cartao", "boleto"])).min(1),
    pix_expiration_hours: z.number().int().min(1).max(72),
    boleto_due_days: z.number().int().min(1).max(30),
    seller_commission_rate: z.number().min(0).max(1).optional(),
    listing_review_days: z.number().int().min(1).max(30).optional(),
    seller_shipping_days: z.number().int().min(1).max(30).optional(),
    payout_release_days: z.number().int().min(1).max(90).optional(),
    proposal_floor_min_percent: z.number().min(0).max(100).optional(),
    proposal_floor_max_percent: z.number().min(0).max(100).optional(),
    proposal_floor_default_percent: z.number().min(0).max(100).optional(),
  }).passthrough(),
}).passthrough();

export type ProdutoApi = z.infer<typeof produtoApiSchema>;
export type OfertaApi = z.infer<typeof ofertaApiSchema>;
export type RespostaRegrasApi = z.infer<typeof respostaRegrasApiSchema>;
