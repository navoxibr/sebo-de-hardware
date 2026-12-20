import "server-only";

import { z } from "zod";
import { configuracaoApi } from "@/lib/api/http/cliente";
import { api } from "@/lib/api";
import { reaisParaCentavos } from "@/lib/api/http/mapeador";
import { ErroCheckout } from "./erro";
import type { CotacaoCheckout, EntradaPedido, Pedido } from "./contrato";
import type { AnexoDisputa, MotivoDisputa } from "@/lib/pedido";
import type { Produto } from "@/lib/types";

const respostaCarrinhoSchema = z.object({
  cart: z.object({
    id: z.string().min(1),
    items: z.array(z.object({
      id: z.string().min(1),
      quantity: z.number().int().positive().optional(),
      metadata: z.record(z.string(), z.unknown()).nullable().optional(),
    }).passthrough()).default([]),
    subtotal: z.union([z.number(), z.string()]).optional(),
  }).passthrough(),
}).passthrough();

function modoErro(status: number, corpo: unknown) {
  const dados = typeof corpo === "object" && corpo !== null ? corpo as Record<string, unknown> : {};
  const codigo = typeof dados.codigo === "string" ? dados.codigo : "api-checkout";
  const mensagem = typeof dados.erro === "string"
    ? dados.erro
    : status === 404
      ? "Esta operação do checkout ainda não está disponível na API."
      : "Não foi possível concluir esta etapa da compra. Tente novamente.";
  return new ErroCheckout(mensagem, codigo, status, dados.detalhes);
}

async function requisitar<T>(
  caminho: string,
  metodo: "GET" | "POST" | "DELETE",
  corpo?: unknown,
  extras: { chaveIdempotencia?: string; token?: string } = {},
): Promise<T> {
  const { baseUrl, chave } = configuracaoApi();
  const url = new URL(caminho.replace(/^\/+/, ""), baseUrl);
  const cabecalhos = new Headers({
    accept: "application/json",
    "x-publishable-api-key": chave,
  });
  const multipart = typeof FormData !== "undefined" && corpo instanceof FormData;
  if (corpo !== undefined && !multipart) cabecalhos.set("content-type", "application/json");
  if (extras.token) cabecalhos.set("authorization", `Bearer ${extras.token}`);
  if (extras.chaveIdempotencia) cabecalhos.set("Idempotency-Key", extras.chaveIdempotencia);

  const controller = new AbortController();
  const timeoutMs = Math.min(30_000, Math.max(500, Number(process.env.SEBO_API_TIMEOUT_MS) || 8_000));
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let resposta: Response;
    try {
      resposta = await fetch(url, {
        method: metodo,
        headers: cabecalhos,
        ...(corpo !== undefined ? { body: multipart ? corpo as FormData : JSON.stringify(corpo) } : {}),
        cache: "no-store",
        signal: controller.signal,
      });
    } catch {
      throw new ErroCheckout(
        controller.signal.aborted ? "A loja demorou para responder. Tente novamente." : "Não foi possível acessar a loja agora.",
        controller.signal.aborted ? "timeout" : "rede",
        503,
      );
    }
    let json: unknown;
    try {
      json = resposta.status === 204 ? undefined : await resposta.json();
    } catch {
      throw new ErroCheckout("A loja devolveu uma resposta inválida.", "resposta-invalida", 502);
    }
    if (!resposta.ok) throw modoErro(resposta.status, json);
    return json as T;
  } finally {
    clearTimeout(timeout);
  }
}

function regiaoObrigatoria() {
  const id = process.env.SEBO_API_REGION_ID?.trim();
  if (!id) {
    throw new ErroCheckout("Configure SEBO_API_REGION_ID para criar carrinhos no modo HTTP.", "configuracao", 503);
  }
  return id;
}

interface CarrinhoApi {
  id: string;
  items: { id: string; quantity?: number; metadata?: Record<string, unknown> | null }[];
  subtotal?: number | string;
}

async function lerCarrinhoApi(id: string): Promise<CarrinhoApi> {
  const resposta = await requisitar<unknown>(`store/carts/${encodeURIComponent(id)}?fields=*items,*items.metadata,*items.product,*shipping_methods,*promotions`, "GET");
  const parsed = respostaCarrinhoSchema.safeParse(resposta);
  if (!parsed.success) throw new ErroCheckout("A loja devolveu um carrinho em formato inesperado.", "resposta-invalida", 502);
  return parsed.data.cart;
}

async function produtosPorOferta(ids: string[]): Promise<Map<string, Produto>> {
  const lista = await api.listar({ porPagina: 500 });
  return new Map(lista.itens.filter((produto) => ids.includes(produto.id)).map((produto) => [produto.id, produto]));
}

function ofertaDoItem(item: CarrinhoApi["items"][number]) {
  const id = item.metadata?.offer_id;
  if (typeof id !== "string" || !id) {
    throw new ErroCheckout("A loja devolveu um item sem oferta vinculada.", "resposta-invalida", 502);
  }
  return id;
}

export async function criarCarrinhoHttp(): Promise<string> {
  const regionId = regiaoObrigatoria();
  const resposta = await requisitar<unknown>("store/carts", "POST", { region_id: regionId });
  const parsed = respostaCarrinhoSchema.safeParse(resposta);
  if (!parsed.success) throw new ErroCheckout("A loja não devolveu o carrinho criado.", "resposta-invalida", 502);
  return parsed.data.cart.id;
}

export async function lerCarrinhoHttp(id: string) {
  const carrinho = await lerCarrinhoApi(id);
  const ofertaIds = carrinho.items.map(ofertaDoItem);
  const produtos = await produtosPorOferta(ofertaIds);
  const itens = ofertaIds.flatMap((ofertaId) => {
    const produto = produtos.get(ofertaId);
    return produto ? [produto] : [];
  });
  const porVendedor = new Map<string, { id: string; nome: string; quantidade: number }>();
  for (const produto of itens) {
    const idVendedor = produto.vendedor?.id ?? "vendedor-sem-perfil";
    const nome = produto.vendedor?.nome ?? "Vendedor";
    const anterior = porVendedor.get(idVendedor);
    porVendedor.set(idVendedor, { id: idVendedor, nome, quantidade: (anterior?.quantidade ?? 0) + 1 });
  }
  return {
    id,
    itens,
    subtotal: Math.round(Number(carrinho.subtotal ?? 0) * 100),
    disponiveis: itens.filter((produto) => produto.status === "disponivel").map((produto) => produto.slug),
    vendedores: [...porVendedor.values()],
  };
}

export async function alterarItensHttp(id: string, acao: "adicionar" | "remover" | "substituir", slugs: string[]) {
  const atual = await lerCarrinhoApi(id);
  const ids = atual.items.map(ofertaDoItem);
  const lista = await api.listar({ porPagina: 500 });
  const produtos = new Map(lista.itens.map((produto) => [produto.slug, produto]));

  if (acao === "remover") {
    const remover = new Set(slugs);
    const produtoIds = new Set(slugs.map((slug) => produtos.get(slug)?.id).filter((valor): valor is string => !!valor));
    const linhas = atual.items.filter((item, indice) => remover.has(slugs[indice] ?? "") || produtoIds.has(ofertaDoItem(item)));
    await Promise.all(linhas.map((item) => requisitar(`store/carts/${encodeURIComponent(id)}/line-items/${encodeURIComponent(item.id)}`, "DELETE")));
  } else {
    const alvo = acao === "substituir" ? [...new Set([...ids, ...slugs.map((slug) => produtos.get(slug)?.id).filter((v): v is string => !!v)])] : ids;
    for (const slug of slugs) {
      const produto = produtos.get(slug);
      if (!produto) throw new ErroCheckout("Essa peça não está no catálogo.", "produto-nao-encontrado", 404);
      if (alvo.includes(produto.id)) continue;
      await requisitar(`store/carts/${encodeURIComponent(id)}/line-items`, "POST", { offer_id: produto.id, quantity: 1 });
      alvo.push(produto.id);
    }
  }
  return lerCarrinhoHttp(id);
}

export async function cotarFreteProdutoHttp(slug: string, cep: string, cidade: string, uf: string) {
  const produto = await api.buscarPorSlug(slug);
  if (!produto) throw new ErroCheckout("Essa peça não está no catálogo.", "produto-nao-encontrado", 404);
  const carrinhoId = await criarCarrinhoHttp();
  await alterarItensHttp(carrinhoId, "adicionar", [slug]);
  await requisitar(`store/carts/${encodeURIComponent(carrinhoId)}`, "POST", {
    shipping_address: {
      postal_code: cep.replace(/\D/g, ""),
      city: cidade,
      province: uf,
      country_code: "br",
    },
  });
  const resposta = await requisitar<unknown>(`store/shipping-options?cart_id=${encodeURIComponent(carrinhoId)}`, "GET");
  const parsed = z.object({
    shipping_options: z.record(z.string(), z.array(z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      amount: z.union([z.number(), z.string()]),
      type: z.object({ label: z.string().optional() }).passthrough().optional(),
    }).passthrough())),
  }).safeParse(resposta);
  if (!parsed.success) throw new ErroCheckout("A loja devolveu opções de frete em formato inesperado.", "resposta-invalida", 502);
  const vendedorId = produto.vendedor?.id ?? Object.keys(parsed.data.shipping_options)[0] ?? "vendedor";
  const opcoes = parsed.data.shipping_options[vendedorId] ?? Object.values(parsed.data.shipping_options).flat();
  return {
    grupos: [{
      id: vendedorId,
      vendedorId,
      vendedorNome: produto.vendedor?.nome ?? "Vendedor",
      slugs: [slug],
      opcoes: opcoes.map((opcao) => ({
        id: opcao.id,
        nome: opcao.type?.label ?? opcao.name,
        prazo: opcao.name,
        valor: reaisParaCentavos(opcao.amount),
      })),
    }],
  };
}

const cotacaoSchema = z.object({
  cartId: z.string().min(1),
  itens: z.array(z.unknown()),
  indisponiveis: z.array(z.unknown()),
  grupos: z.array(z.unknown()),
  pagamento: z.enum(["pix", "cartao", "boleto"]),
  meiosDisponiveis: z.array(z.enum(["pix", "cartao", "boleto"])),
  cartaoDisponivel: z.boolean(),
  totais: z.object({ subtotal: z.number().int().nonnegative(), frete: z.number().int().nonnegative().nullable(), desconto: z.number().int().nonnegative(), total: z.number().int().nonnegative().nullable() }),
  parcelas: z.array(z.object({ quantidade: z.number().int().min(1).max(12), valor: z.number().int().nonnegative(), taxaJuros: z.number().min(0), total: z.number().int().nonnegative() })),
  pronta: z.boolean(),
}).passthrough();

export async function cotarCheckoutHttp(
  id: string,
  entrada: Pick<EntradaPedido, "pagamento" | "cupom" | "fretes"> & { cep: string },
): Promise<CotacaoCheckout> {
  const resposta = await requisitar<{ quote?: unknown }>(`store/carts/${encodeURIComponent(id)}/checkout-quote`, "POST", {
    postal_code: entrada.cep,
    payment_method: entrada.pagamento,
    ...(entrada.cupom ? { coupon_code: entrada.cupom } : {}),
    shipping_option_ids: entrada.fretes,
  });
  const parsed = cotacaoSchema.safeParse(resposta?.quote);
  if (!parsed.success) throw new ErroCheckout("A loja devolveu uma cotação em formato inesperado.", "resposta-invalida", 502);
  return {
    ...parsed.data,
    carrinhoId: parsed.data.cartId,
    itens: parsed.data.itens as Produto[],
    indisponiveis: parsed.data.indisponiveis as Produto[],
    grupos: parsed.data.grupos as CotacaoCheckout["grupos"],
    meiosDisponiveis: parsed.data.meiosDisponiveis.filter((meio) => meio !== "cartao"),
    cartaoDisponivel: false,
  };
}

const eventoPedidoSchema = z.object({
  estado: z.string().min(1),
  ocorridoEm: z.string().min(1),
  motivo: z.string().optional(),
}).passthrough();

const acompanhamentoPedidoSchema = z.object({
  estado: z.string().min(1),
  historico: z.array(eventoPedidoSchema).default([]),
  rastreio: z.object({ codigo: z.string(), transportadora: z.string(), url: z.string() }).optional(),
  prazoContestacaoAte: z.string().nullable().optional(),
  podeConfirmarRecebimento: z.boolean().optional(),
  podeAbrirDisputa: z.boolean().optional(),
  valorRetido: z.number().nonnegative().optional(),
  disputa: z.object({
    estado: z.string().min(1),
    criadaEm: z.string().min(1),
    motivo: z.enum(["item_diferente", "defeito_nao_declarado", "item_faltando", "avaria_no_transporte", "nao_recebido"]),
    descricao: z.string(),
    anexos: z.array(z.object({ id: z.string(), nome: z.string(), tipo: z.string(), tamanho: z.number().nonnegative() })),
    proximoPasso: z.string().optional(),
    resultado: z.object({
      decisao: z.enum(["reembolso_integral", "reembolso_parcial", "sem_reembolso"]),
      resumo: z.string().min(1),
      decididaEm: z.string().min(1),
      valores: z.object({
        reembolsoComprador: z.number().nonnegative(),
        freteRetorno: z.number().nonnegative(),
        custoAnalise: z.number().nonnegative(),
        repasseVendedor: z.number().nonnegative(),
      }),
    }).optional(),
  }).optional(),
}).passthrough();

const pedidoSchema = z.object({
  id: z.string().min(1),
  criadoEm: z.string().min(1),
  pagamento: z.enum(["pix", "cartao", "boleto"]),
  statusPagamento: z.enum(["aguardando", "pago", "expirado", "recusado"]),
  itens: z.array(z.unknown()),
  grupos: z.array(z.unknown()),
  totais: z.object({ subtotal: z.number(), frete: z.number().nullable(), desconto: z.number(), total: z.number().nullable() }),
  email: z.string(),
  nome: z.string(),
  endereco: z.object({ cep: z.string(), rua: z.string(), numero: z.string(), complemento: z.string().optional(), bairro: z.string(), cidade: z.string(), uf: z.string() }),
  acompanhamento: acompanhamentoPedidoSchema.optional(),
}).passthrough();

function validarPedido(valor: unknown): Pedido {
  const parsed = pedidoSchema.safeParse(valor);
  if (!parsed.success) throw new ErroCheckout("A loja devolveu o pedido em formato inesperado.", "resposta-invalida", 502);
  return { ...parsed.data, demonstracao: false, itens: parsed.data.itens as Pedido["itens"], grupos: parsed.data.grupos as Pedido["grupos"] };
}

export async function criarPedidoHttp(id: string, entrada: EntradaPedido, chaveIdempotencia: string, token?: string): Promise<Pedido> {
  const resposta = await requisitar<{ order?: unknown }>(`store/carts/${encodeURIComponent(id)}/checkout`, "POST", {
    email: entrada.email,
    customer: { name: entrada.nome, cpf: entrada.cpf },
    shipping_address: {
      postal_code: entrada.endereco.cep.replace(/\D/g, ""),
      address_1: entrada.endereco.rua,
      address_2: entrada.endereco.numero,
      address_3: entrada.endereco.complemento ?? "",
      neighborhood: entrada.endereco.bairro,
      city: entrada.endereco.cidade,
      province: entrada.endereco.uf,
      country_code: "br",
    },
    payment_method: entrada.pagamento,
    ...(entrada.cupom ? { coupon_code: entrada.cupom } : {}),
    shipping_option_ids: entrada.fretes,
    ...(entrada.parcela ? { installments: entrada.parcela } : {}),
    ...(entrada.tokenPagamento ? { payment_token: entrada.tokenPagamento } : {}),
  }, { chaveIdempotencia, ...(token ? { token } : {}) });
  return validarPedido(resposta?.order);
}

export async function obterPedidoHttp(id: string): Promise<Pedido> {
  const resposta = await requisitar<{ order?: unknown }>(`store/order-groups/${encodeURIComponent(id)}/checkout`, "GET");
  return validarPedido(resposta?.order);
}

export async function regenerarPixHttp(id: string): Promise<Pedido> {
  const resposta = await requisitar<{ order?: unknown }>(`store/order-groups/${encodeURIComponent(id)}/payments/pix`, "POST", {});
  return validarPedido(resposta?.order);
}

export async function obterPdfBoletoHttp(id: string): Promise<Uint8Array> {
  const { baseUrl, chave } = configuracaoApi();
  const url = new URL(`store/order-groups/${encodeURIComponent(id)}/payments/boleto.pdf`, baseUrl);
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      headers: { accept: "application/pdf", "x-publishable-api-key": chave },
      cache: "no-store",
      signal: AbortSignal.timeout(Math.min(30_000, Math.max(500, Number(process.env.SEBO_API_TIMEOUT_MS) || 8_000))),
    });
  } catch {
    throw new ErroCheckout("Não foi possível acessar o boleto agora.", "rede", 503);
  }
  if (!resposta.ok) throw modoErro(resposta.status, undefined);
  if (!resposta.headers.get("content-type")?.toLowerCase().includes("application/pdf")) {
    throw new ErroCheckout("A loja não devolveu um PDF válido.", "resposta-invalida", 502);
  }
  return new Uint8Array(await resposta.arrayBuffer());
}

export async function associarCarrinhoHttp(id: string, token: string): Promise<void> {
  await requisitar(`store/carts/${encodeURIComponent(id)}/merge`, "POST", {}, { token });
}

export async function listarPedidosHttp(token: string): Promise<Pedido[]> {
  const resposta = await requisitar<{ orders?: unknown[] }>("store/customers/me/orders", "GET", undefined, { token });
  if (!Array.isArray(resposta?.orders)) throw new ErroCheckout("A loja devolveu uma lista de pedidos inválida.", "resposta-invalida", 502);
  return resposta.orders.map(validarPedido);
}

export async function obterPedidoContaHttp(id: string, token: string): Promise<Pedido> {
  const resposta = await requisitar<{ order?: unknown }>(`store/customers/me/orders/${encodeURIComponent(id)}`, "GET", undefined, { token });
  return validarPedido(resposta?.order);
}

const anexoDisputaSchema = z.object({ id: z.string().min(1), nome: z.string().min(1), tipo: z.string().min(1), tamanho: z.number().int().positive() });

function validarAnexo(valor: unknown): AnexoDisputa {
  const parsed = anexoDisputaSchema.safeParse(valor);
  if (!parsed.success) throw new ErroCheckout("A loja devolveu um anexo em formato inesperado.", "resposta-invalida", 502);
  return parsed.data;
}

export async function confirmarRecebimentoHttp(id: string, token: string): Promise<Pedido> {
  const resposta = await requisitar<{ order?: unknown }>(`store/customers/me/orders/${encodeURIComponent(id)}/confirm-receipt`, "POST", {}, { token });
  return validarPedido(resposta?.order);
}

export async function enviarAnexoDisputaHttp(id: string, token: string, arquivo: File): Promise<AnexoDisputa> {
  const form = new FormData();
  form.set("arquivo", arquivo, arquivo.name);
  const resposta = await requisitar<{ attachment?: unknown; anexo?: unknown }>(
    `store/customers/me/orders/${encodeURIComponent(id)}/disputes/attachments`,
    "POST",
    form,
    { token },
  );
  return validarAnexo(resposta?.attachment ?? resposta?.anexo);
}

export async function removerAnexoDisputaHttp(id: string, token: string, anexoId: string): Promise<void> {
  await requisitar(`store/customers/me/orders/${encodeURIComponent(id)}/disputes/attachments/${encodeURIComponent(anexoId)}`, "DELETE", undefined, { token });
}

export async function abrirDisputaHttp(
  id: string,
  token: string,
  entrada: { motivo: MotivoDisputa; descricao: string; anexos: Pick<AnexoDisputa, "id" | "tipo">[]; avisosConfirmados: true },
): Promise<Pedido> {
  const resposta = await requisitar<{ order?: unknown }>(`store/customers/me/orders/${encodeURIComponent(id)}/disputes`, "POST", {
    reason: entrada.motivo,
    description: entrada.descricao,
    attachment_ids: entrada.anexos.map((anexo) => anexo.id),
    notices_acknowledged: entrada.avisosConfirmados,
  }, { token });
  return validarPedido(resposta?.order);
}
