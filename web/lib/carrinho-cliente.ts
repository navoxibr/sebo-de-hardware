"use client";

import { useLoja } from "./carrinho";
import type { CarrinhoSnapshot } from "./api/checkout/contrato";

export class ErroCarrinhoCliente extends Error {
  constructor(message: string, readonly codigo = "carrinho", readonly status = 0) {
    super(message);
    this.name = "ErroCarrinhoCliente";
  }
}

let inicializacao: Promise<CarrinhoSnapshot> | null = null;
let filaAlteracoes: Promise<unknown> = Promise.resolve();

async function pedir<T>(caminho: string, metodo: "GET" | "POST", corpo?: unknown): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(caminho, {
      method: metodo,
      credentials: "same-origin",
      cache: "no-store",
      headers: corpo === undefined ? { accept: "application/json" } : { accept: "application/json", "content-type": "application/json" },
      ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
    });
  } catch {
    throw new ErroCarrinhoCliente("Não foi possível acessar seu carrinho. Confira a conexão e tente novamente.", "rede");
  }
  let dados: unknown;
  try {
    dados = await resposta.json();
  } catch {
    throw new ErroCarrinhoCliente("A loja devolveu uma resposta inválida.", "resposta-invalida", 502);
  }
  if (!resposta.ok) {
    const erro = typeof dados === "object" && dados !== null ? dados as Record<string, unknown> : {};
    throw new ErroCarrinhoCliente(
      typeof erro.erro === "string" ? erro.erro : "Não foi possível atualizar seu carrinho.",
      typeof erro.codigo === "string" ? erro.codigo : "carrinho",
      resposta.status,
    );
  }
  return dados as T;
}

function guardar(carrinho: CarrinhoSnapshot) {
  useLoja.getState().definirCarrinho(carrinho);
  return carrinho;
}

function serializar<T>(tarefa: () => Promise<T>): Promise<T> {
  const resultado = filaAlteracoes.then(tarefa, tarefa);
  filaAlteracoes = resultado.then(() => undefined, () => undefined);
  return resultado;
}

export async function sincronizarCarrinhoCliente(): Promise<CarrinhoSnapshot> {
  const atual = useLoja.getState();
  if (atual.carrinhoCarregado) {
    return {
      id: atual.carrinhoId ?? "",
      itens: atual.produtosCarrinho,
      subtotal: atual.subtotalCarrinho,
      disponiveis: atual.produtosCarrinho.filter((produto) => produto.status === "disponivel").map((produto) => produto.slug),
      vendedores: atual.vendedoresCarrinho,
    };
  }
  if (inicializacao) return inicializacao;
  inicializacao = serializar(async () => {
    const carrinho = await pedir<CarrinhoSnapshot>("/api/carrinho", "GET");
    const legados = useLoja.getState().itens;
    if (legados.length) {
      return guardar(await pedir<CarrinhoSnapshot>("/api/carrinho", "POST", { acao: "substituir", slugs: legados }));
    }
    return guardar(carrinho);
  }).finally(() => {
    inicializacao = null;
  });
  return inicializacao;
}

export async function adicionarCarrinhoCliente(slug: string): Promise<CarrinhoSnapshot> {
  await sincronizarCarrinhoCliente();
  return serializar(async () => guardar(await pedir<CarrinhoSnapshot>("/api/carrinho", "POST", { acao: "adicionar", slug })));
}

export async function removerCarrinhoCliente(slug: string): Promise<CarrinhoSnapshot> {
  await sincronizarCarrinhoCliente();
  return serializar(async () => guardar(await pedir<CarrinhoSnapshot>("/api/carrinho", "POST", { acao: "remover", slug })));
}

export async function mesclarCarrinhoCliente(): Promise<CarrinhoSnapshot> {
  await sincronizarCarrinhoCliente();
  return serializar(async () => guardar(await pedir<CarrinhoSnapshot>("/api/carrinho/mesclar", "POST", {})));
}
