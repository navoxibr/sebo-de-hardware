import type { CategoriaSlug, ConectorAlimentacaoGpu, ModeloHardware, RequisitosCompatibilidadeGpu } from "@/lib/types";
import { ErroApi } from "./erro";
import type { ProdutoApi } from "./esquemas";
import { categoriaDoSebo } from "./sebo";

const paraTexto = (valor: unknown): string | undefined => {
  if (typeof valor === "string" && valor.trim()) return valor.trim();
  if (typeof valor === "number" && Number.isFinite(valor)) return String(valor);
  return undefined;
};

const CONECTORES_GPU: ConectorAlimentacaoGpu[] = ["6 pinos", "8 pinos", "2× 8 pinos", "12VHPWR", "12V-2x6"];

function inteiroPositivo(valor: unknown): number | null {
  return typeof valor === "number" && Number.isSafeInteger(valor) && valor > 0 ? valor : null;
}

function mapearCompatibilidadeGpu(valor: unknown, categoria: CategoriaSlug): RequisitosCompatibilidadeGpu | undefined {
  if (categoria !== "placas-de-video" || !valor || typeof valor !== "object" || Array.isArray(valor)) return undefined;
  const bruto = valor as Record<string, unknown>;
  const lista = bruto.conectores_requeridos;
  let conectoresRequeridos: ConectorAlimentacaoGpu[] | null = null;
  if (Array.isArray(lista) && lista.every((item) =>
    typeof item === "string" && CONECTORES_GPU.includes(item as ConectorAlimentacaoGpu),
  )) {
    conectoresRequeridos = [...new Set(lista as ConectorAlimentacaoGpu[])];
  }
  return {
    potenciaMinimaFonteW: inteiroPositivo(bruto.potencia_minima_fonte_w),
    conectoresRequeridos,
    comprimentoMm: inteiroPositivo(bruto.comprimento_mm),
  };
}

function mapearCategoria(produto: ProdutoApi): CategoriaSlug {
  const handle = produto.categories?.find((categoria) => categoria.handle)?.handle
    ?? paraTexto(produto.metadata?.categoria);
  const categoria = categoriaDoSebo(handle ?? null);
  if (!categoria) {
    throw new ErroApi("A loja enviou uma categoria que ainda não existe no catálogo do Sebo.", "resposta-invalida");
  }
  return categoria.slug;
}

function mapaEspecificacoes(produto: ProdutoApi): Record<string, string> {
  const especificacoes: Record<string, string> = {};
  for (const atributo of produto.product_attribute_values ?? []) {
    const nome = atributo.attribute?.name ?? atributo.attribute?.handle;
    const valor = paraTexto(atributo.name ?? atributo.value);
    if (nome && valor) especificacoes[nome] = valor;
  }
  for (const atributo of produto.scoped_attributes ?? []) {
    const nome = atributo.name ?? atributo.handle;
    const valores = atributo.values?.map((valor) => valor.name ?? valor.handle).filter((v): v is string => !!v);
    if (nome && valores?.length) especificacoes[nome] = valores.join(", ");
  }
  const extras = produto.metadata?.especificacoes;
  if (extras && typeof extras === "object" && !Array.isArray(extras)) {
    for (const [chave, valor] of Object.entries(extras)) {
      const texto = paraTexto(valor);
      if (texto) especificacoes[chave] = texto;
    }
  }
  return especificacoes;
}

export function mapearDadosModeloApi(
  produto: ProdutoApi,
): Omit<ModeloHardware, "origem" | "referencia" | "ofertas"> {
  const categoria = mapearCategoria(produto);
  const marcaDoTitulo = produto.title.trim().split(/\s+/)[0] ?? produto.title;
  const marca = paraTexto(produto.metadata?.marca ?? produto.metadata?.brand) ?? marcaDoTitulo;
  const modelo = paraTexto(produto.metadata?.modelo ?? produto.metadata?.model ?? produto.subtitle)
    ?? (produto.title.trim().slice(marca.length).trim() || produto.title.trim());
  const imagens = [...new Set([
    ...(produto.images ?? []).map((imagem) => imagem.url),
    ...(produto.thumbnail ? [produto.thumbnail] : []),
  ])];

  return {
    id: produto.id,
    slug: produto.handle,
    categoria,
    marca,
    modelo,
    especificacoes: mapaEspecificacoes(produto),
    imagens,
    fotosIlustrativas: produto.metadata?.fotos_ilustrativas === true || imagens.length === 0,
    compatibilidadeGpu: mapearCompatibilidadeGpu(produto.metadata?.compatibilidade_gpu, categoria),
  };
}
