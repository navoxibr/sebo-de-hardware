import "server-only";

import { ErroCheckout } from "./erro";
import {
  associarCarrinhoHttp,
  criarCarrinhoHttp,
  criarPedidoHttp,
  cotarCheckoutHttp,
  alterarItensHttp,
  cotarFreteProdutoHttp,
  lerCarrinhoHttp,
  listarPedidosHttp,
  abrirDisputaHttp,
  confirmarRecebimentoHttp,
  enviarAnexoDisputaHttp,
  obterPedidoContaHttp,
  obterPedidoHttp,
  regenerarPixHttp,
} from "./http";
import {
  associarCarrinhoMock,
  criarCarrinhoMock,
  criarPedidoMock,
  cotarCheckoutMock,
  alterarItensMock,
  cotarFreteProdutoMock,
  lerCarrinhoMock,
  listarPedidosMock,
  abrirDisputaPedidoMock,
  confirmarRecebimentoPedidoMock,
  enviarAnexoDisputaPedidoMock,
  removerAnexoDisputaPedidoMock,
  obterPedidoContaMock,
  obterPedidoMock,
  pdfBoletoMock,
  regenerarPixMock,
} from "./mock";
import type { EntradaPedido, ResumoPedido } from "./contrato";
import type { AnexoDisputa, MotivoDisputa } from "@/lib/pedido";
import { lerTokenSessao, lerUsuarioSessao } from "@/lib/api/conta/servidor";

function modo(): "mock" | "http" {
  const valor = process.env.SEBO_API_MODO?.trim().toLowerCase() || "mock";
  if (valor !== "mock" && valor !== "http") throw new ErroCheckout("SEBO_API_MODO deve ser 'mock' ou 'http'.", "configuracao", 500);
  return valor;
}

export async function criarCarrinho() {
  return modo() === "mock" ? criarCarrinhoMock() : criarCarrinhoHttp();
}

export async function lerCarrinho(id: string) {
  return modo() === "mock" ? lerCarrinhoMock(id) : lerCarrinhoHttp(id);
}

export async function alterarItens(
  id: string,
  acao: "adicionar" | "remover" | "substituir",
  slugs: string[],
) {
  return modo() === "mock" ? alterarItensMock(id, acao, slugs) : alterarItensHttp(id, acao, slugs, await lerTokenSessao());
}

export async function cotarFreteProduto(slug: string, cep: string) {
  return modo() === "mock"
    ? cotarFreteProdutoMock(slug, cep)
    : cotarFreteProdutoHttp(slug, cep);
}

export async function cotarCheckout(
  id: string,
  entrada: Pick<EntradaPedido, "pagamento" | "cupom" | "fretes"> & { cep: string },
) {
  return modo() === "mock" ? cotarCheckoutMock(id, entrada) : cotarCheckoutHttp(id, entrada, await lerTokenSessao());
}

export async function criarPedido(
  id: string,
  entrada: EntradaPedido,
  chaveIdempotencia: string,
  clienteId?: string,
  token?: string,
) {
  if (entrada.pagamento === "cartao") {
    throw new ErroCheckout("Cartão temporariamente indisponível: o gateway ainda não foi configurado.", "gateway-indisponivel", 409);
  }
  return modo() === "mock"
    ? criarPedidoMock(id, entrada, chaveIdempotencia, clienteId)
    : criarPedidoHttp(id, entrada, token);
}

export async function obterPedido(id: string) {
  return modo() === "mock" ? obterPedidoMock(id) : obterPedidoHttp(id, await lerTokenSessao());
}

export async function regenerarPix(id: string) {
  return modo() === "mock" ? regenerarPixMock(id) : regenerarPixHttp(id, await lerTokenSessao());
}

export async function mesclarCarrinho(id: string, token: string) {
  if (modo() === "mock") return associarCarrinhoMock(id, token);
  return associarCarrinhoHttp(id, token);
}

export async function listarPedidos(token: string) {
  let pedidos;
  if (modo() === "http") pedidos = await listarPedidosHttp(token);
  else {
    const usuario = await lerUsuarioSessao(token);
    if (!usuario) throw new ErroCheckout("Entre novamente para ver seus pedidos.", "nao-autenticado", 401);
    pedidos = await listarPedidosMock(usuario.id);
  }
  return pedidos.map((pedido): ResumoPedido => ({
    id: pedido.id,
    criadoEm: pedido.criadoEm,
    pagamento: pedido.pagamento,
    statusPagamento: pedido.statusPagamento,
    itens: pedido.itens,
    totais: pedido.totais,
    vendedores: [...new Set(pedido.grupos.map((grupo) => grupo.vendedorNome))],
    ...(pedido.acompanhamento ? { acompanhamento: pedido.acompanhamento } : {}),
  }));
}

export async function obterPedidoConta(id: string, token: string) {
  if (modo() === "http") return obterPedidoContaHttp(id, token);
  const usuario = await lerUsuarioSessao(token);
  if (!usuario) throw new ErroCheckout("Entre novamente para ver este pedido.", "nao-autenticado", 401);
  return obterPedidoContaMock(id, usuario.id);
}

async function clienteObrigatorio(token: string): Promise<string> {
  const usuario = await lerUsuarioSessao(token);
  if (!usuario) throw new ErroCheckout("Entre novamente para continuar.", "nao-autenticado", 401);
  return usuario.id;
}

export async function confirmarRecebimentoPedido(id: string, token: string) {
  if (modo() === "http") return confirmarRecebimentoHttp(id, token);
  return confirmarRecebimentoPedidoMock(id, await clienteObrigatorio(token));
}

export async function enviarAnexoDisputaPedido(id: string, token: string, arquivo: File) {
  if (modo() === "http") return enviarAnexoDisputaHttp(id, token, arquivo);
  return enviarAnexoDisputaPedidoMock(id, await clienteObrigatorio(token), arquivo);
}

export async function removerAnexoDisputaPedido(id: string, token: string, anexoId: string) {
  // Na API, um arquivo que não entra na abertura da disputa fica de fora dela.
  if (modo() === "http") return;
  return removerAnexoDisputaPedidoMock(id, await clienteObrigatorio(token), anexoId);
}

export async function abrirDisputaPedido(
  id: string,
  token: string,
  entrada: { motivo: MotivoDisputa; descricao: string; anexos: Pick<AnexoDisputa, "id" | "tipo">[]; avisosConfirmados: true },
) {
  if (modo() === "http") return abrirDisputaHttp(id, token, entrada);
  return abrirDisputaPedidoMock(id, await clienteObrigatorio(token), entrada);
}

export async function pdfBoleto(id: string) {
  if (modo() === "mock") return pdfBoletoMock(id);
  throw new ErroCheckout("A loja não emite boleto.", "boleto-indisponivel", 404);
}
