import { z } from "zod";
import { precificarProduto } from "@/lib/api/precificar";
import type { Regras } from "@/lib/api/regras";
import { removerDadosPessoais } from "@/lib/api/vendedor-publico";
import { CATEGORIAS } from "@/lib/config";
import type { CategoriaSlug, Condicao, Produto } from "@/lib/types";

/** Contrato de `/store/sebo/*`, descrito em docs/openapi/sebo-loja.yaml no backend. Valores em centavos. */
const produtoSeboSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  categoria: z.string().nullable(),
  marca: z.string(),
  modelo: z.string(),
  condicao: z.object({ codigo: z.string(), nome: z.string() }).nullable(),
  status: z.enum(["disponivel", "reservado", "vendido"]),
  preco: z.number().int().nonnegative(),
  precoPix: z.number().int().nonnegative(),
  precoNovo: z.number().int().nonnegative().nullable(),
  economiaPercentual: z.number().nullable(),
  etiqueta: z.array(z.object({ valor: z.string(), rotulo: z.string() })),
  codigo: z.string().nullable(),
  especificacoes: z.record(z.string(), z.string()),
  testes: z.array(z.object({ nome: z.string(), resultado: z.enum(["aprovado", "atencao"]), detalhe: z.string(), origem: z.string() })),
  ficha: z.object({
    usoMineracao: z.enum(["nunca", "minerou", "desconhecido"]),
    defeitos: z.string().nullable(),
    reparos: z.string().nullable(),
    notaFiscal: z.boolean(),
    acessorios: z.array(z.string()),
  }).nullable(),
  imagens: z.array(z.string()),
  fotosIlustrativas: z.boolean(),
  vendedor: z.object({ id: z.string(), nome: z.string(), handle: z.string().nullable() }),
  criadoEm: z.string(),
});

export type ProdutoSebo = z.infer<typeof produtoSeboSchema>;

export const respostaListagemSeboSchema = z.object({
  itens: z.array(produtoSeboSchema),
  total: z.number().int().nonnegative(),
});
export const respostaProdutoSeboSchema = z.object({ produto: produtoSeboSchema });
export const respostaProdutosSeboSchema = z.object({ itens: z.array(produtoSeboSchema) });
export const respostaSalvosSeboSchema = z.object({ salvos: z.array(produtoSeboSchema) });
export const respostaCategoriasSeboSchema = z.object({
  categorias: z.array(z.object({ slug: z.string(), nome: z.string() })),
});
export const respostaRegrasSeboSchema = z.object({
  regras: z.object({
    descontoPixPercentual: z.number().min(0).max(100),
    diasParaContestar: z.number().int().min(1),
    formasDePagamento: z.array(z.literal("pix")).min(1),
  }),
});

const HORAS_PARA_PAGAR_PIX = 2;
const SEM_BOLETO = 0;

export function mapearRegrasSebo({ regras }: z.infer<typeof respostaRegrasSeboSchema>): Regras {
  return {
    descontoPix: regras.descontoPixPercentual / 100,
    parcelas: [{ quantidade: 1, taxaJuros: 0 }],
    prazoContestacaoDias: regras.diasParaContestar,
    meiosPagamento: regras.formasDePagamento,
    expiracaoPixHoras: HORAS_PARA_PAGAR_PIX,
    vencimentoBoletoDiasUteis: SEM_BOLETO,
  };
}

const APELIDOS_CATEGORIA: Record<string, CategoriaSlug> = { gpu: "placas-de-video" };

export function categoriaDoSebo(slug: string | null) {
  const alvo = slug ? APELIDOS_CATEGORIA[slug] ?? slug : null;
  return CATEGORIAS.find((categoria) => categoria.slug === alvo);
}

const CONDICOES_SEBO: Record<string, Condicao> = {
  impecavel: "impecavel",
  new: "impecavel",
  like_new: "impecavel",
  "muito-bom": "muito-bom",
  very_good: "muito-bom",
  bom: "bom",
  good: "bom",
  used: "bom",
  "com-marcas": "com-marcas",
  fair: "com-marcas",
  poor: "com-marcas",
};

const ULID_NO_FIM = /-[0-9a-hjkmnp-tv-z]{26}$/;

/** O slug da API identifica a unidade (`<modelo>-<ulid>`); as páginas da loja usam só o do modelo. */
export function slugDoModelo(slugDaUnidade: string): string {
  return slugDaUnidade.replace(ULID_NO_FIM, "");
}

const NAO_INFORMADO = "Não informado";

/** Devolve `null` para categoria ou condição que a loja ainda não sabe mostrar. */
export function mapearProdutoSebo(produto: ProdutoSebo, regras: Regras): Produto | null {
  const categoria = categoriaDoSebo(produto.categoria);
  const condicao = produto.condicao ? CONDICOES_SEBO[produto.condicao.codigo] : undefined;
  if (!categoria || !condicao) return null;

  const { ficha } = produto;
  const precoNovo = produto.precoNovo ?? produto.preco;
  const [primeira, segunda, terceira] = categoria.etiquetaChaves.map((rotulo, indice) =>
    produto.etiqueta[indice] ?? { rotulo, valor: produto.especificacoes[rotulo] ?? NAO_INFORMADO });

  return {
    id: produto.id,
    slug: slugDoModelo(produto.slug),
    categoria: categoria.slug,
    marca: produto.marca,
    modelo: produto.modelo,
    condicao,
    status: produto.status,
    vendedor: {
      id: produto.vendedor.id,
      nome: produto.vendedor.nome,
      ...(produto.vendedor.handle ? { identificador: produto.vendedor.handle, slug: produto.vendedor.handle } : {}),
    },
    ...(ficha ? {
      detalhesAnuncio: {
        ...(ficha.defeitos ? { defeitos: removerDadosPessoais(ficha.defeitos) } : {}),
        ...(ficha.reparos ? { reparos: removerDadosPessoais(ficha.reparos) } : {}),
        ...(ficha.acessorios.length ? { acessorios: ficha.acessorios.map((item) => removerDadosPessoais(item)) } : {}),
        ...(ficha.usoMineracao !== "desconhecido" ? { usadaEmMineracao: ficha.usoMineracao === "minerou" } : {}),
        notaFiscal: ficha.notaFiscal ? "sim" as const : "nao" as const,
        temNotaFiscal: ficha.notaFiscal,
      },
    } : {}),
    preco: produto.preco,
    parcelas: precificarProduto(produto.preco, precoNovo, regras).parcelas,
    precoPix: produto.precoPix,
    economiaPercentual: Math.max(0, produto.economiaPercentual ?? 0),
    precoNovo,
    etiqueta: [primeira, segunda, terceira],
    codigo: produto.codigo ?? produto.id,
    especificacoes: produto.especificacoes,
    testes: produto.testes.map(({ nome, resultado, detalhe }) => ({ nome, resultado, detalhe })),
    ficha: {
      lote: produto.codigo ?? produto.id,
      origem: produto.vendedor.nome,
      usoEstimado: NAO_INFORMADO,
      recebidoEm: produto.criadoEm,
    },
    imagens: produto.imagens,
    fotosIlustrativas: produto.fotosIlustrativas,
    criadoEm: produto.criadoEm,
  };
}
