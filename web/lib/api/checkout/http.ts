import "server-only";

import { z } from "zod";
import { api } from "@/lib/api";
import { configuracaoApi } from "@/lib/api/http/cliente";
import { mapearProdutoSebo, respostaProdutoSeboSchema, respostaProdutosSeboSchema, slugDoModelo } from "@/lib/api/http/sebo";
import { formatarPreco } from "@/lib/format";
import type { AcompanhamentoPedido, AnexoDisputa, DisputaPedido, MotivoDisputa, ResultadoDisputa } from "@/lib/pedido";
import type { Produto } from "@/lib/types";
import { montarSnapshot, type CarrinhoSnapshot, type CotacaoCheckout, type EntradaPedido, type OpcaoFrete, type Pedido } from "./contrato";
import { ErroCheckout } from "./erro";

function erroDaApi(status: number, corpo: unknown) {
  const dados = typeof corpo === "object" && corpo !== null ? corpo as Record<string, unknown> : {};
  const mensagem = typeof dados.message === "string" && status < 500
    ? dados.message
    : "Não foi possível concluir esta etapa da compra. Tente novamente.";
  return new ErroCheckout(mensagem, typeof dados.type === "string" ? dados.type : "api-checkout", status);
}

async function requisitar<T>(
  caminho: string,
  schema: z.ZodType<T>,
  opcoes: { metodo?: "GET" | "POST" | "DELETE"; corpo?: unknown; token?: string } = {},
): Promise<T> {
  const { baseUrl, chave } = configuracaoApi();
  const { metodo = "GET", corpo, token } = opcoes;
  const multipart = corpo instanceof FormData;
  const cabecalhos = new Headers({ accept: "application/json", "x-publishable-api-key": chave });
  if (corpo !== undefined && !multipart) cabecalhos.set("content-type", "application/json");
  if (token) cabecalhos.set("authorization", `Bearer ${token}`);

  let resposta: Response;
  try {
    resposta = await fetch(new URL(caminho, baseUrl), {
      method: metodo,
      headers: cabecalhos,
      ...(corpo !== undefined ? { body: multipart ? corpo : JSON.stringify(corpo) } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(Math.min(30_000, Math.max(500, Number(process.env.SEBO_API_TIMEOUT_MS) || 15_000))),
    });
  } catch (falha) {
    const demorou = falha instanceof DOMException && falha.name === "TimeoutError";
    throw new ErroCheckout(
      demorou ? "A loja demorou para responder. Tente novamente." : "Não foi possível acessar a loja agora.",
      demorou ? "timeout" : "rede",
      503,
    );
  }

  const json: unknown = await resposta.json().catch(() => undefined);
  if (!resposta.ok) throw erroDaApi(resposta.status, json);
  const lido = schema.safeParse(json);
  if (!lido.success) throw new ErroCheckout("A loja devolveu uma resposta em formato inesperado.", "resposta-invalida", 502);
  return lido.data;
}

// Cada checkout da API leva uma peça só, então o carrinho fica no cookie: o id é a lista de anúncios.
const PREFIXO_CARRINHO = "itens";
const SEPARADOR = "~";
const ID_ANUNCIO = /^offer_[0-9A-Za-z]{1,40}$/;
const MAXIMO_ITENS = 30;

export function idDoCarrinho(anuncios: string[]): string {
  return [PREFIXO_CARRINHO, ...new Set(anuncios)].join(SEPARADOR);
}

export function anunciosDoCarrinho(id: string): string[] {
  const [prefixo, ...anuncios] = id.split(SEPARADOR);
  if (prefixo !== PREFIXO_CARRINHO || anuncios.length > MAXIMO_ITENS || !anuncios.every((anuncio) => ID_ANUNCIO.test(anuncio))) {
    throw new ErroCheckout("Não encontramos este carrinho.", "carrinho-nao-encontrado", 404);
  }
  return anuncios;
}

async function lerAnuncio(id: string): Promise<Produto | null> {
  try {
    const [{ produto }, regras] = await Promise.all([
      requisitar(`store/sebo/produtos/${encodeURIComponent(id)}`, respostaProdutoSeboSchema),
      api.regras(),
    ]);
    return mapearProdutoSebo(produto, regras);
  } catch (erro) {
    if (erro instanceof ErroCheckout && erro.status === 404) return null;
    throw erro;
  }
}

async function lerAnuncios(ids: string[]): Promise<Produto[]> {
  return (await Promise.all(ids.map(lerAnuncio))).filter((produto) => produto !== null);
}

const vendedorDo = (produto: Produto) => ({
  id: produto.vendedor?.id ?? "vendedor",
  nome: produto.vendedor?.nome ?? "Vendedor",
});

async function snapshot(ids: string[]): Promise<CarrinhoSnapshot> {
  const itens = await lerAnuncios(ids);
  const grupos = new Map<string, { id: string; nome: string; itens: Produto[] }>();
  for (const produto of itens) {
    const vendedor = vendedorDo(produto);
    const grupo = grupos.get(vendedor.id) ?? { ...vendedor, itens: [] };
    grupo.itens.push(produto);
    grupos.set(vendedor.id, grupo);
  }
  return montarSnapshot(idDoCarrinho(itens.map((produto) => produto.id)), itens, [...grupos.values()]);
}

export async function criarCarrinhoHttp(): Promise<string> {
  return idDoCarrinho([]);
}

export async function lerCarrinhoHttp(id: string): Promise<CarrinhoSnapshot> {
  return snapshot(anunciosDoCarrinho(id));
}

const respostaIgnorada = z.unknown();

export async function alterarItensHttp(
  id: string,
  acao: "adicionar" | "remover" | "substituir",
  slugs: string[],
  token?: string,
): Promise<CarrinhoSnapshot> {
  const atuais = await lerAnuncios(anunciosDoCarrinho(id));

  if (acao === "remover") {
    const alvos = new Set(slugs.map(slugDoModelo));
    const saem = atuais.filter((produto) => alvos.has(produto.slug));
    if (token) {
      await Promise.all(saem.map((produto) =>
        requisitar(`store/sebo/carrinho/${encodeURIComponent(produto.id)}`, respostaIgnorada, { metodo: "DELETE", token })));
    }
    return snapshot(atuais.filter((produto) => !alvos.has(produto.slug)).map((produto) => produto.id));
  }

  const novos: Produto[] = [];
  for (const slug of slugs) {
    if (atuais.some((produto) => produto.slug === slugDoModelo(slug))) continue;
    const produto = await api.buscarPorSlug(slug);
    if (produto) novos.push(produto);
    else if (acao === "adicionar") throw new ErroCheckout("Essa peça não está no catálogo.", "produto-nao-encontrado", 404);
  }
  const anuncios = [...atuais, ...novos].map((produto) => produto.id);
  if (anuncios.length > MAXIMO_ITENS) {
    throw new ErroCheckout(`O carrinho aceita até ${MAXIMO_ITENS} peças.`, "carrinho-cheio", 400);
  }
  if (token && novos.length) {
    await requisitar("store/sebo/carrinho", respostaIgnorada, {
      metodo: "POST",
      corpo: { anuncioIds: novos.map((produto) => produto.id) },
      token,
    });
  }
  return snapshot(anuncios);
}

export async function associarCarrinhoHttp(id: string, token: string): Promise<CarrinhoSnapshot> {
  const anuncios = anunciosDoCarrinho(id);
  const { itens } = anuncios.length
    ? await requisitar("store/sebo/carrinho", respostaProdutosSeboSchema, { metodo: "POST", corpo: { anuncioIds: anuncios }, token })
    : await requisitar("store/sebo/carrinho", respostaProdutosSeboSchema, { token });
  return snapshot(itens.slice(0, MAXIMO_ITENS).map((item) => item.id));
}

const freteSchema = z.object({
  id: z.string(),
  nome: z.string(),
  transportadora: z.string().nullable(),
  prazoDias: z.number().nullable(),
  valor: z.number().int().nonnegative(),
  erro: z.string().nullable(),
});
type Frete = z.infer<typeof freteSchema>;

const respostaFreteSchema = z.object({ fretes: z.array(freteSchema), erro: z.string().nullable() });

function prazoDoFrete(frete: Frete): string {
  if (frete.prazoDias === null) return "Prazo a confirmar com a transportadora";
  return `${frete.prazoDias} ${frete.prazoDias === 1 ? "dia útil" : "dias úteis"}`;
}

async function fretesDoAnuncio(anuncioId: string, cep: string): Promise<OpcaoFrete[]> {
  const resposta = await requisitar(
    `store/sebo/produtos/${encodeURIComponent(anuncioId)}/frete?cep=${encodeURIComponent(cep)}`,
    respostaFreteSchema,
  );
  const opcoes = resposta.fretes.filter((frete) => !frete.erro);
  if (!opcoes.length) {
    throw new ErroCheckout(resposta.erro ?? "Não há entrega desta peça para o CEP informado.", "frete-indisponivel", 422);
  }
  return opcoes.map((frete) => ({
    id: frete.id,
    nome: frete.transportadora ? `${frete.transportadora} ${frete.nome}` : frete.nome,
    prazo: prazoDoFrete(frete),
    valor: frete.valor,
  }));
}

function grupoDoProduto(produto: Produto, opcoes: OpcaoFrete[]) {
  const vendedor = vendedorDo(produto);
  return { id: vendedor.id, vendedorId: vendedor.id, vendedorNome: vendedor.nome, slugs: [produto.slug], opcoes };
}

export async function cotarFreteProdutoHttp(slug: string, cep: string) {
  const produto = await api.buscarPorSlug(slug);
  if (!produto) throw new ErroCheckout("Essa peça não está no catálogo.", "produto-nao-encontrado", 404);
  return { grupos: [grupoDoProduto(produto, await fretesDoAnuncio(produto.id, cep))] };
}

const checkoutSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["aberto", "aguardando-pagamento", "pago"]),
  item: z.object({ anuncioId: z.string(), titulo: z.string(), preco: z.number(), precoPix: z.number() }).nullable(),
  contato: z.object({ nome: z.string(), email: z.string() }).nullable(),
  endereco: z.object({
    cep: z.string(),
    logradouro: z.string(),
    numero: z.string(),
    complemento: z.string().nullable().optional(),
    bairro: z.string(),
    cidade: z.string(),
    uf: z.string(),
  }).nullable(),
  fretes: z.array(freteSchema),
  freteSelecionado: z.string().nullable(),
  cupom: z.string().nullable(),
  totais: z.object({ subtotal: z.number(), descontoPix: z.number(), frete: z.number(), desconto: z.number(), total: z.number() }),
  pagamento: z.object({
    pix: z.object({ copiaECola: z.string().nullable(), expiraEm: z.string().nullable() }).nullable(),
  }).nullable(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
});
type Checkout = z.infer<typeof checkoutSchema>;
const respostaCheckoutSchema = z.object({ checkout: checkoutSchema });

const abrirCheckout = async (anuncioId: string, token?: string) =>
  (await requisitar("store/sebo/checkouts", respostaCheckoutSchema, { metodo: "POST", corpo: { anuncioId }, token })).checkout;

const alterarCheckout = async (id: string, corpo: unknown, token?: string) =>
  (await requisitar(`store/sebo/checkouts/${encodeURIComponent(id)}`, respostaCheckoutSchema, { metodo: "POST", corpo, token })).checkout;

const UMA_PECA_POR_PEDIDO =
  "Cada peça gera um pedido e um Pix próprios. Deixe uma peça no carrinho ou use “Comprar agora” no anúncio.";

export async function cotarCheckoutHttp(
  id: string,
  entrada: Pick<EntradaPedido, "pagamento" | "cupom" | "fretes"> & { cep: string },
  token?: string,
): Promise<CotacaoCheckout> {
  const [itens, regras] = await Promise.all([lerAnuncios(anunciosDoCarrinho(id)), api.regras()]);
  const disponiveis = itens.filter((produto) => produto.status === "disponivel");
  const indisponiveis = itens.filter((produto) => produto.status !== "disponivel");
  if (disponiveis.length > 1) throw new ErroCheckout(UMA_PECA_POR_PEDIDO, "uma-peca-por-pedido", 409);
  if (!regras.meiosPagamento.includes(entrada.pagamento)) {
    throw new ErroCheckout("Essa forma de pagamento está indisponível.", "pagamento-indisponivel", 409);
  }

  const base = {
    carrinhoId: id,
    itens: disponiveis,
    indisponiveis,
    pagamento: entrada.pagamento,
    promocoesAtivas: true,
    meiosDisponiveis: regras.meiosPagamento,
    cartaoDisponivel: false,
    parcelas: [],
  };
  const [produto] = disponiveis;
  if (!produto) {
    return { ...base, grupos: [], totais: { subtotal: 0, frete: null, desconto: 0, total: null }, pronta: false };
  }

  const opcoes = await fretesDoAnuncio(produto.id, entrada.cep);
  const grupo = grupoDoProduto(produto, opcoes);
  const escolhida = opcoes.find((opcao) => opcao.id === entrada.fretes[grupo.id]) ?? (opcoes.length === 1 ? opcoes[0] : undefined);

  let descontoCupom = 0;
  if (entrada.cupom) {
    const aberto = await abrirCheckout(produto.id, token);
    descontoCupom = (await alterarCheckout(aberto.id, { cupom: entrada.cupom }, token)).totais.desconto;
  }
  const desconto = produto.preco - produto.precoPix + descontoCupom;
  const frete = escolhida?.valor ?? null;
  return {
    ...base,
    grupos: [{ ...grupo, ...(escolhida ? { selecionada: escolhida.id } : {}) }],
    ...(entrada.cupom ? { cupom: { codigo: entrada.cupom.toUpperCase(), descricao: `${formatarPreco(descontoCupom)} de desconto` } } : {}),
    totais: { subtotal: produto.preco, frete, desconto, total: frete === null ? null : produto.preco - desconto + frete },
    pronta: frete !== null && indisponiveis.length === 0,
  };
}

async function pedidoDoCheckout(checkout: Checkout): Promise<Pedido> {
  const produto = checkout.item ? await lerAnuncio(checkout.item.anuncioId) : null;
  const vendedor = produto ? vendedorDo(produto) : { id: "vendedor", nome: "Vendedor" };
  const frete = checkout.fretes.find((opcao) => opcao.id === checkout.freteSelecionado);
  const itens = checkout.item ? [{
    slug: produto?.slug ?? checkout.item.anuncioId,
    nome: checkout.item.titulo,
    valor: checkout.item.preco,
    vendedorId: vendedor.id,
    vendedorNome: vendedor.nome,
  }] : [];
  const pix = checkout.pagamento?.pix;
  const statusPagamento = checkout.status === "pago" ? "pago" : checkout.status === "aberto" ? "expirado" : "aguardando";
  const { totais, endereco } = checkout;

  return {
    id: checkout.id,
    criadoEm: checkout.criadoEm,
    demonstracao: false,
    pagamento: "pix",
    statusPagamento,
    itens,
    grupos: [{
      id: vendedor.id,
      vendedorId: vendedor.id,
      vendedorNome: vendedor.nome,
      itens,
      frete: totais.frete,
      prazoFrete: frete ? `${frete.nome}, ${prazoDoFrete(frete).toLowerCase()}` : "Envio direto do vendedor",
    }],
    totais: {
      subtotal: totais.subtotal + totais.descontoPix,
      frete: totais.frete,
      desconto: totais.descontoPix + totais.desconto,
      total: totais.total,
    },
    email: checkout.contato?.email ?? "",
    nome: checkout.contato?.nome ?? "",
    endereco: {
      cep: endereco?.cep ?? "",
      rua: endereco?.logradouro ?? "",
      numero: endereco?.numero ?? "",
      complemento: endereco?.complemento ?? undefined,
      bairro: endereco?.bairro ?? "",
      cidade: endereco?.cidade ?? "",
      uf: endereco?.uf ?? "",
    },
    ...(checkout.cupom ? { cupom: checkout.cupom } : {}),
    pix: {
      copiaECola: pix?.copiaECola ?? "",
      qrCode: pix?.copiaECola ?? "",
      expiraEm: pix?.expiraEm ?? checkout.atualizadoEm,
    },
    ...(statusPagamento === "aguardando" ? {
      acompanhamento: { estado: "aguardando_pagamento", historico: [{ estado: "aguardando_pagamento", ocorridoEm: checkout.criadoEm }] },
    } : {}),
  };
}

export async function criarPedidoHttp(id: string, entrada: EntradaPedido, token?: string): Promise<Pedido> {
  const anuncios = anunciosDoCarrinho(id);
  if (anuncios.length !== 1) throw new ErroCheckout(UMA_PECA_POR_PEDIDO, "uma-peca-por-pedido", 409);
  const freteId = Object.values(entrada.fretes)[0];
  if (!freteId) throw new ErroCheckout("Escolha uma opção de entrega antes de continuar.", "frete-incompleto", 422);

  const { endereco } = entrada;
  const aberto = await abrirCheckout(anuncios[0], token);
  await alterarCheckout(aberto.id, {
    contato: { nome: entrada.nome, email: entrada.email },
    endereco: {
      cep: endereco.cep,
      logradouro: endereco.rua,
      numero: endereco.numero,
      complemento: endereco.complemento || null,
      bairro: endereco.bairro,
      cidade: endereco.cidade,
      uf: endereco.uf,
    },
    ...(entrada.cupom ? { cupom: entrada.cupom } : {}),
    freteId,
  }, token);
  const { checkout } = await requisitar(`store/sebo/checkouts/${encodeURIComponent(aberto.id)}/pagamento`, respostaCheckoutSchema, {
    metodo: "POST",
    corpo: { forma: "pix", cpf: entrada.cpf },
    token,
  });
  return pedidoDoCheckout(checkout);
}

export async function obterPedidoHttp(id: string, token?: string): Promise<Pedido> {
  const { checkout } = await requisitar(`store/sebo/checkouts/${encodeURIComponent(id)}`, respostaCheckoutSchema, { token });
  return pedidoDoCheckout(checkout);
}

export async function regenerarPixHttp(id: string, token?: string): Promise<Pedido> {
  const { checkout } = await requisitar(`store/sebo/checkouts/${encodeURIComponent(id)}/pagamento`, respostaCheckoutSchema, {
    metodo: "POST",
    corpo: { forma: "pix" },
    token,
  });
  return pedidoDoCheckout(checkout);
}

const pedidoSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["pago", "enviado", "entregue", "em-disputa", "concluido", "reembolsado", "cancelado"]),
  item: z.object({ anuncioId: z.string().nullable(), slug: z.string().nullable(), titulo: z.string(), preco: z.number() }).nullable(),
  vendedor: z.object({ id: z.string(), nome: z.string() }).nullable(),
  contato: z.object({ nome: z.string(), email: z.string() }).nullable(),
  endereco: checkoutSchema.shape.endereco,
  frete: z.string().nullable(),
  totais: z.object({ subtotal: z.number(), frete: z.number(), desconto: z.number(), total: z.number() }),
  rastreio: z.object({ codigo: z.string(), url: z.string().nullable() }).nullable(),
  prazos: z.object({ contestarAte: z.string().nullable() }),
  podeConfirmarRecebimento: z.boolean(),
  podeAbrirDisputa: z.boolean(),
  historico: z.array(z.object({ status: z.string(), motivo: z.string().nullable(), em: z.string() })),
  criadoEm: z.string(),
});
type PedidoSebo = z.infer<typeof pedidoSchema>;
const respostaPedidoSchema = z.object({ pedido: pedidoSchema });
const respostaPedidosSchema = z.object({
  itens: z.array(pedidoSchema),
  total: z.number(),
  pendentes: z.array(z.object({ checkoutId: z.string() })),
});

const disputaSchema = z.object({
  status: z.enum(["aberta", "decidida"]),
  motivo: z.string(),
  descricao: z.string(),
  evidencias: z.array(z.object({ arquivoId: z.string(), tipo: z.enum(["foto", "video"]) })),
  decisao: z.object({
    resultado: z.enum(["liberado-ao-vendedor", "reembolso-total", "reembolso-parcial"]),
    reembolso: z.number(),
    valorVendedor: z.number(),
    custos: z.object({ freteDevolucao: z.number(), analise: z.number() }),
    justificativa: z.string(),
    em: z.string(),
  }).nullable(),
  criadaEm: z.string(),
});
const respostaDisputaSchema = z.object({ disputa: disputaSchema });

const DECISOES: Record<"liberado-ao-vendedor" | "reembolso-total" | "reembolso-parcial", ResultadoDisputa> = {
  "liberado-ao-vendedor": "sem_reembolso",
  "reembolso-total": "reembolso_integral",
  "reembolso-parcial": "reembolso_parcial",
};

function mapearDisputa(disputa: z.infer<typeof disputaSchema>): DisputaPedido {
  const { decisao } = disputa;
  return {
    estado: disputa.status,
    criadaEm: disputa.criadaEm,
    motivo: disputa.motivo.replaceAll("-", "_") as MotivoDisputa,
    descricao: disputa.descricao,
    anexos: disputa.evidencias.map((evidencia, indice) => ({
      id: evidencia.arquivoId,
      nome: `${evidencia.tipo === "video" ? "Vídeo" : "Foto"} ${indice + 1}`,
      tipo: evidencia.tipo === "video" ? "video/mp4" : "image/jpeg",
      tamanho: 0,
    })),
    ...(decisao ? {
      resultado: {
        decisao: DECISOES[decisao.resultado],
        resumo: decisao.justificativa,
        decididaEm: decisao.em,
        valores: {
          reembolsoComprador: decisao.reembolso,
          freteRetorno: decisao.custos.freteDevolucao,
          custoAnalise: decisao.custos.analise,
          repasseVendedor: decisao.valorVendedor,
        },
      },
    } : {}),
  };
}

const estadoDaLoja = (status: string) => status.replaceAll("-", "_");

function mapearPedido(pedido: PedidoSebo, disputa?: DisputaPedido): Pedido {
  const vendedor = pedido.vendedor ?? { id: "vendedor", nome: "Vendedor" };
  const { totais, endereco } = pedido;
  const itens = pedido.item ? [{
    slug: slugDoModelo(pedido.item.slug ?? pedido.item.anuncioId ?? pedido.id),
    nome: pedido.item.titulo,
    valor: pedido.item.preco,
    vendedorId: vendedor.id,
    vendedorNome: vendedor.nome,
  }] : [];
  const acompanhamento: AcompanhamentoPedido = {
    estado: estadoDaLoja(pedido.status),
    historico: pedido.historico.map((evento) => ({
      estado: estadoDaLoja(evento.status),
      ocorridoEm: evento.em,
      ...(evento.motivo ? { motivo: evento.motivo } : {}),
    })),
    ...(pedido.rastreio ? {
      rastreio: { codigo: pedido.rastreio.codigo, transportadora: pedido.frete ?? "Transportadora", url: pedido.rastreio.url ?? "" },
    } : {}),
    prazoContestacaoAte: pedido.prazos.contestarAte,
    podeConfirmarRecebimento: pedido.podeConfirmarRecebimento,
    podeAbrirDisputa: pedido.podeAbrirDisputa,
    ...(pedido.status === "em-disputa" ? { valorRetido: totais.total } : {}),
    ...(disputa ? { disputa } : {}),
  };
  return {
    id: pedido.id,
    criadoEm: pedido.criadoEm,
    demonstracao: false,
    pagamento: "pix",
    statusPagamento: "pago",
    itens,
    grupos: [{
      id: vendedor.id,
      vendedorId: vendedor.id,
      vendedorNome: vendedor.nome,
      itens,
      frete: totais.frete,
      prazoFrete: pedido.frete ?? "Envio direto do vendedor",
    }],
    totais: { subtotal: totais.subtotal, frete: totais.frete, desconto: totais.desconto, total: totais.total },
    email: pedido.contato?.email ?? "",
    nome: pedido.contato?.nome ?? "",
    endereco: {
      cep: endereco?.cep ?? "",
      rua: endereco?.logradouro ?? "",
      numero: endereco?.numero ?? "",
      complemento: endereco?.complemento ?? undefined,
      bairro: endereco?.bairro ?? "",
      cidade: endereco?.cidade ?? "",
      uf: endereco?.uf ?? "",
    },
    acompanhamento,
  };
}

const PEDIDOS_POR_PAGINA = 50;
const PREFIXO_CHECKOUT = "cart_";

export async function listarPedidosHttp(token: string): Promise<Pedido[]> {
  const pagina = (numero: number) =>
    requisitar(`store/sebo/pedidos?pagina=${numero}&porPagina=${PEDIDOS_POR_PAGINA}`, respostaPedidosSchema, { token });
  const primeira = await pagina(1);
  const restantes = Math.max(0, Math.ceil(primeira.total / PEDIDOS_POR_PAGINA) - 1);
  const demais = await Promise.all(Array.from({ length: restantes }, (_, indice) => pagina(indice + 2)));
  const pendentes = await Promise.all(primeira.pendentes.map(({ checkoutId }) => obterPedidoHttp(checkoutId, token)));
  return [...pendentes, ...[primeira, ...demais].flatMap(({ itens }) => itens).map((pedido) => mapearPedido(pedido))];
}

const caminhoDoPedido = (id: string) => `store/sebo/pedidos/${encodeURIComponent(id)}`;

async function comDisputa(pedido: PedidoSebo, token: string): Promise<Pedido> {
  if (!pedido.historico.some((evento) => evento.status === "em-disputa")) return mapearPedido(pedido);
  const { disputa } = await requisitar(`${caminhoDoPedido(pedido.id)}/disputa`, respostaDisputaSchema, { token });
  return mapearPedido(pedido, mapearDisputa(disputa));
}

export async function obterPedidoContaHttp(id: string, token: string): Promise<Pedido> {
  if (id.startsWith(PREFIXO_CHECKOUT)) return obterPedidoHttp(id, token);
  const { pedido } = await requisitar(caminhoDoPedido(id), respostaPedidoSchema, { token });
  return comDisputa(pedido, token);
}

export async function confirmarRecebimentoHttp(id: string, token: string): Promise<Pedido> {
  const { pedido } = await requisitar(`${caminhoDoPedido(id)}/confirmar-recebimento`, respostaPedidoSchema, { metodo: "POST", token });
  return comDisputa(pedido, token);
}

export async function enviarAnexoDisputaHttp(id: string, token: string, arquivo: File): Promise<AnexoDisputa> {
  const corpo = new FormData();
  corpo.set("arquivo", arquivo, arquivo.name);
  const { evidencia } = await requisitar(
    `${caminhoDoPedido(id)}/disputa/evidencias`,
    z.object({ evidencia: z.object({ arquivoId: z.string() }) }),
    { metodo: "POST", corpo, token },
  );
  return { id: evidencia.arquivoId, nome: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size };
}

export async function abrirDisputaHttp(
  id: string,
  token: string,
  entrada: { motivo: MotivoDisputa; descricao: string; anexos: Pick<AnexoDisputa, "id" | "tipo">[] },
): Promise<Pedido> {
  await requisitar(`${caminhoDoPedido(id)}/disputa`, respostaDisputaSchema, {
    metodo: "POST",
    corpo: {
      motivo: entrada.motivo.replaceAll("_", "-"),
      descricao: entrada.descricao,
      evidencias: entrada.anexos.map((anexo) => anexo.id),
    },
    token,
  });
  return obterPedidoContaHttp(id, token);
}
