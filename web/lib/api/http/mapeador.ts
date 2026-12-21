import { CATEGORIAS } from "@/lib/config";
import { REGRAS_MOCK, type Regras } from "@/lib/api/regras";
import { removerDadosPessoais } from "@/lib/api/vendedor-publico";
import { precificarProduto } from "@/lib/api/precificar";
import type { CategoriaSlug, Condicao, ConectorAlimentacaoGpu, DetalhesAnuncio, FaixaReferencia, ModeloHardware, Produto, RequisitosCompatibilidadeGpu, SeloAnuncio, VendedorProduto } from "@/lib/types";
import { ErroApi } from "./erro";
import type { OfertaApi, ProdutoApi, RespostaRegrasApi } from "./esquemas";

const paraTexto = (valor: unknown): string | undefined => {
  if (typeof valor === "string" && valor.trim()) return valor.trim();
  if (typeof valor === "number" && Number.isFinite(valor)) return String(valor);
  return undefined;
};

function mapearSeloAnuncio(valor: unknown): SeloAnuncio | undefined {
  return valor === "declarado" || valor === "documentado" ? valor : undefined;
}

function mapearFaixaReferencia(valor: unknown): FaixaReferencia | undefined {
  if (!valor || typeof valor !== "object") return undefined;
  const faixa = valor as Record<string, unknown>;
  const minimo = faixa.minimo_centavos;
  const maximo = faixa.maximo_centavos;
  if (
    typeof minimo !== "number" || !Number.isSafeInteger(minimo) || minimo < 0 ||
    typeof maximo !== "number" || !Number.isSafeInteger(maximo) || maximo < minimo
  ) return undefined;
  const atualizadaEm = paraTexto(faixa.atualizada_em);
  return { minimo, maximo, ...(atualizadaEm ? { atualizadaEm } : {}) };
}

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

function mapearDetalhesAnuncio(valor: unknown): DetalhesAnuncio | undefined {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return undefined;
  const bruto = valor as Record<string, unknown>;
  const lista = (campo: unknown) => {
    if (!Array.isArray(campo)) return undefined;
    const itens = campo.flatMap((item) => {
      if (typeof item !== "string") return [];
      const seguro = removerDadosPessoais(item.trim(), 120);
      if (!seguro || /\[(?:contato|documento|endereço) removido\]/i.test(seguro)) return [];
      return [seguro];
    }).slice(0, 10);
    return itens.length ? itens : undefined;
  };
  const defeitos = lista(bruto.defeitos);
  const reparos = lista(bruto.reparos);
  const acessorios = lista(bruto.acessorios);
  const notaFiscal = bruto.nota_fiscal === "sim" || bruto.nota_fiscal === "nao" ? bruto.nota_fiscal : undefined;
  const detalhes: DetalhesAnuncio = {
    ...(defeitos ? { defeitos } : {}),
    ...(reparos ? { reparos } : {}),
    ...(acessorios ? { acessorios } : {}),
    ...(notaFiscal ? { notaFiscal } : {}),
  };
  return Object.keys(detalhes).length ? detalhes : undefined;
}

/** Medusa envia os valores monetários em reais; o domínio do front guarda centavos. */
export function reaisParaCentavos(valor: number | string): number {
  const reais = Number(valor);
  if (!Number.isFinite(reais) || reais < 0) {
    throw new ErroApi("A loja enviou um preço inválido.", "resposta-invalida");
  }
  return Math.round(reais * 100);
}

export function mapearRegrasApi(resposta: RespostaRegrasApi): Regras {
  return {
    descontoPix: resposta.rules.pix_discount_rate,
    parcelas: resposta.rules.installments.map((parcela) => ({
      quantidade: parcela.count,
      taxaJuros: parcela.interest_rate,
    })).sort((a, b) => a.quantidade - b.quantidade),
    prazoContestacaoDias: resposta.rules.receiving_dispute_window_days,
    meiosPagamento: resposta.rules.payment_methods,
    expiracaoPixHoras: resposta.rules.pix_expiration_hours,
    vencimentoBoletoDiasUteis: resposta.rules.boleto_due_days,
    ...(resposta.rules.seller_commission_rate !== undefined || resposta.rules.listing_review_days !== undefined || resposta.rules.seller_shipping_days !== undefined || resposta.rules.payout_release_days !== undefined || resposta.rules.proposal_floor_min_percent !== undefined || resposta.rules.proposal_floor_max_percent !== undefined || resposta.rules.proposal_floor_default_percent !== undefined
      ? {
          anuncios: {
            ...(resposta.rules.seller_commission_rate !== undefined ? { comissaoPercentual: resposta.rules.seller_commission_rate } : {}),
            ...(resposta.rules.listing_review_days !== undefined ? { prazoRevisaoDias: resposta.rules.listing_review_days } : {}),
            ...(resposta.rules.seller_shipping_days !== undefined ? { prazoEnvioDias: resposta.rules.seller_shipping_days } : {}),
            ...(resposta.rules.payout_release_days !== undefined ? { prazoRepasseDias: resposta.rules.payout_release_days } : {}),
            ...(resposta.rules.proposal_floor_min_percent !== undefined ? { pisoPropostasMinimoPercentual: resposta.rules.proposal_floor_min_percent } : {}),
            ...(resposta.rules.proposal_floor_max_percent !== undefined ? { pisoPropostasMaximoPercentual: resposta.rules.proposal_floor_max_percent } : {}),
            ...(resposta.rules.proposal_floor_default_percent !== undefined ? { pisoPropostasPadraoPercentual: resposta.rules.proposal_floor_default_percent } : {}),
          },
        }
      : {}),
  };
}

function normalizar(valor: string): string {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[_\s]+/g, "-");
}

function mapearCategoria(produto: ProdutoApi): CategoriaSlug {
  const handle = produto.categories?.find((categoria) => categoria.handle)?.handle
    ?? paraTexto(produto.metadata?.categoria);
  const categoria = CATEGORIAS.find((item) => item.slug === handle);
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

function mapearCondicao(oferta: OfertaApi, produto: ProdutoApi): Condicao {
  const valor = normalizar(oferta.condition?.code ?? oferta.condition?.label ?? paraTexto(produto.metadata?.condicao) ?? "");
  if (["impecavel", "excellent", "like-new", "new"].includes(valor)) return "impecavel";
  if (["muito-bom", "very-good", "verygood"].includes(valor)) return "muito-bom";
  if (["bom", "good", "used", "fair"].includes(valor)) return "bom";
  if (["com-marcas", "with-marks", "marked", "poor"].includes(valor)) return "com-marcas";
  throw new ErroApi("A loja enviou uma condição que ainda não foi mapeada.", "resposta-invalida");
}

function mapearPreco(oferta: OfertaApi): number {
  const calculado = oferta.calculated_price;
  if (calculado?.currency_code?.toLowerCase() === "brl") {
    const valor = calculado.calculated_amount_without_tax ?? calculado.calculated_amount;
    if (valor !== undefined) return reaisParaCentavos(valor);
  }
  const preco = oferta.prices?.find((item) => item.currency_code.toLowerCase() === "brl");
  if (!preco) throw new ErroApi("A oferta não tem preço em reais.", "resposta-invalida");
  return reaisParaCentavos(preco.amount);
}

function mapearVendedor(oferta: OfertaApi): VendedorProduto | undefined {
  const nome = oferta.seller?.name?.trim();
  const id = oferta.seller?.id ?? oferta.seller_id;
  if (!nome || !id) return undefined;
  const perfil = oferta.seller?.public_profile;
  const apelido = paraTexto(perfil?.nickname);
  const identificador = paraTexto(oferta.seller?.handle);
  const cidade = paraTexto(perfil?.city);
  const uf = paraTexto(perfil?.state)?.toUpperCase();
  return {
    id,
    nome,
    ...(apelido ? { apelido } : {}),
    ...(identificador ? { identificador, slug: identificador } : {}),
    ...(cidade ? { cidade } : {}),
    ...(uf ? { uf } : {}),
    ...(perfil?.account_created_at ? { criadoEm: perfil.account_created_at } : {}),
    ...(perfil?.person_type ? { tipoPessoa: perfil.person_type } : {}),
    ...(oferta.seller?.logo ? { logo: oferta.seller.logo } : {}),
  };
}

function mapearStatus(oferta: OfertaApi): Produto["status"] {
  const statusMetadata = normalizar(paraTexto(oferta.metadata?.status) ?? "");
  const quantidadeReservada = oferta.inventory_item_link?.flatMap((link) =>
    link.inventory_item?.location_levels ?? [],
  ).reduce((total, nivel) => total + (nivel.reserved_quantity ?? 0), 0) ?? 0;
  const quantidadeEstocada = oferta.inventory_item_link?.flatMap((link) =>
    link.inventory_item?.location_levels ?? [],
  ).reduce((total, nivel) => total + (nivel.stocked_quantity ?? 0), 0) ?? 0;
  if (oferta.metadata?.reservado === true || ["reservado", "reserved"].includes(statusMetadata)) return "reservado";
  if (["vendido", "sold"].includes(statusMetadata)) return "vendido";
  if (quantidadeReservada > 0 && quantidadeEstocada <= quantidadeReservada) return "reservado";
  if ((oferta.in_stock === false || oferta.inventory_quantity === 0) && quantidadeReservada > 0) return "reservado";
  if (oferta.in_stock === false || oferta.inventory_quantity === 0) return "vendido";
  return "disponivel";
}

export function mapearOfertaProduto(oferta: OfertaApi, produto: ProdutoApi, regras: Regras = REGRAS_MOCK): Produto {
  if (oferta.product_id !== produto.id) {
    throw new ErroApi("A oferta recebida não corresponde ao produto.", "resposta-invalida");
  }
  const categoriaSlug = mapearCategoria(produto);
  const categoria = CATEGORIAS.find((item) => item.slug === categoriaSlug)!;
  const especificacoes = mapaEspecificacoes(produto);
  const titulo = produto.title.trim();
  const marca = paraTexto(produto.metadata?.marca ?? produto.metadata?.brand) ?? titulo.split(/\s+/)[0] ?? titulo;
  const modelo = paraTexto(produto.metadata?.modelo ?? produto.metadata?.model ?? produto.subtitle)
    ?? (titulo.slice(marca.length).trim() || titulo);
  const metadata = produto.metadata ?? {};
  const metadataOferta = oferta.metadata ?? {};
  const compatibilidadeGpu = mapearCompatibilidadeGpu(metadata.compatibilidade_gpu, categoriaSlug);
  const detalhesAnuncio = mapearDetalhesAnuncio(metadataOferta.detalhes_anuncio ?? metadata.detalhes_anuncio);
  const aceitaProposta = metadataOferta.aceita_proposta ?? metadata.aceita_proposta;
  const imagens = [...new Set([
    ...(produto.images ?? []).map((imagem) => imagem.url),
    ...(produto.thumbnail ? [produto.thumbnail] : []),
  ])];
  const status = mapearStatus(oferta);
  const novoReais = metadata.preco_novo ?? metadata.precoNovo;
  const precoNovo = novoReais === undefined ? undefined : reaisParaCentavos(String(novoReais));
  const preco = mapearPreco(oferta);
  const precoNovoFinal = precoNovo ?? preco;
  const data = oferta.created_at ?? produto.created_at ?? new Date(0).toISOString();
  const ficha = metadata.ficha && typeof metadata.ficha === "object" ? metadata.ficha as Record<string, unknown> : {};
  const testesMetadata = Array.isArray(metadata.testes) ? metadata.testes : [];
  const testes = testesMetadata.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const registro = item as Record<string, unknown>;
    const nomeTeste = paraTexto(registro.nome);
    const resultado: "aprovado" | "atencao" | undefined = registro.resultado === "aprovado"
      ? "aprovado"
      : registro.resultado === "atencao"
        ? "atencao"
        : undefined;
    const detalhe = paraTexto(registro.detalhe);
    return nomeTeste && resultado && detalhe ? [{ nome: nomeTeste, resultado, detalhe }] : [];
  });

  return {
    id: oferta.id,
    slug: produto.handle,
    categoria: categoriaSlug,
    marca,
    modelo,
    condicao: mapearCondicao(oferta, produto),
    status,
    ...(mapearVendedor(oferta) ? { vendedor: mapearVendedor(oferta) } : {}),
    ...(mapearSeloAnuncio(metadataOferta.selo_anuncio ?? metadata.selo_anuncio)
      ? { seloAnuncio: mapearSeloAnuncio(metadataOferta.selo_anuncio ?? metadata.selo_anuncio) }
      : {}),
    ...(mapearFaixaReferencia(metadataOferta.faixa_referencia ?? metadata.faixa_referencia)
      ? { faixaReferencia: mapearFaixaReferencia(metadataOferta.faixa_referencia ?? metadata.faixa_referencia) }
      : {}),
    ...(detalhesAnuncio ? { detalhesAnuncio } : {}),
    ...(compatibilidadeGpu ? { compatibilidadeGpu } : {}),
    ...(typeof aceitaProposta === "boolean" ? { aceitaProposta } : {}),
    preco,
    ...precificarProduto(preco, precoNovoFinal, regras),
    precoNovo: precoNovoFinal,
    etiqueta: categoria.etiquetaChaves.map((rotulo) => ({
      rotulo,
      valor: especificacoes[rotulo] ?? "Não informado",
    })) as Produto["etiqueta"],
    codigo: oferta.sku ?? oferta.product_variant?.sku ?? oferta.id,
    especificacoes,
    testes,
    ficha: {
      lote: paraTexto(ficha.lote) ?? oferta.sku ?? oferta.id,
      origem: paraTexto(ficha.origem) ?? oferta.seller?.name ?? "Vendedor da oferta",
      usoEstimado: paraTexto(ficha.usoEstimado ?? ficha.uso_estimado) ?? "Não informado",
      recebidoEm: paraTexto(ficha.recebidoEm ?? ficha.recebido_em) ?? data,
    },
    imagens,
    fotosIlustrativas: metadata.fotos_ilustrativas === true || imagens.length === 0,
    criadoEm: data,
  };
}
