import "server-only";

import { randomUUID } from "node:crypto";
import { mascararCpf } from "@/lib/format";
import { cpfValido } from "@/lib/validacao";
import { ErroCarteira } from "./erro";
import type { CarteiraResposta, LancamentoCarteira, SaqueResposta } from "./contrato";

const ITENS_POR_PAGINA = 5;
const SALDO_DISPONIVEL_INICIAL = 68_710;
const SALDO_SACADO_INICIAL = 39_900;

type VerificacaoCarteira = CarteiraResposta["verificacao"];
type SaqueMock = SaqueResposta & { chaveIdempotencia: string };
type ContaCarteiraMock = { cpfPix?: string; saques: Map<string, SaqueMock> };
type BancoCarteiraMock = { contas: Map<string, ContaCarteiraMock> };

declare global {
  // Estado efêmero para demonstrações locais; nunca substitui persistência do Back.
  var __seboCarteiraMock: BancoCarteiraMock | undefined;
}

function banco(): BancoCarteiraMock {
  globalThis.__seboCarteiraMock ??= { contas: new Map() };
  return globalThis.__seboCarteiraMock;
}

function conta(token: string): ContaCarteiraMock {
  let atual = banco().contas.get(token);
  if (!atual) {
    atual = { saques: new Map() };
    banco().contas.set(token, atual);
  }
  return atual;
}

function dataAtras(dias: number) {
  const data = new Date();
  data.setDate(data.getDate() - dias);
  data.setHours(12, 0, 0, 0);
  return data.toISOString();
}

function dataFrente(dias: number) {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  data.setHours(12, 0, 0, 0);
  return data.toISOString();
}

function lancamentosBase(): LancamentoCarteira[] {
  return [
    { id: "mov-4102-venda", data: dataAtras(1), descricao: "Venda #4102 · Processador AMD Ryzen 5", tipo: "venda", status: "em_analise", valor: 42_500, disputaId: null, composicao: { preco: 42_500, comissao: -3_400, taxaPix: -210, liquido: 38_890 } },
    { id: "mov-4098-disputa", data: dataAtras(2), descricao: "Venda #4098 · Radeon RX 6600", tipo: "venda", status: "bloqueado", valor: 72_500, disputaId: "disputa-4098", composicao: { preco: 72_500, comissao: -5_800, taxaPix: -210, liquido: 66_490 } },
    { id: "mov-4101-venda", data: dataAtras(4), descricao: "Venda #4101 · SSD SATA 480 GB", tipo: "venda", status: "em_analise", valor: 22_990, disputaId: null, composicao: { preco: 22_990, comissao: -1_749, taxaPix: -199, liquido: 21_042 } },
    { id: "mov-4097-venda", data: dataAtras(7), descricao: "Venda #4097 · Fonte 650 W 80 Plus Bronze", tipo: "venda", status: "concluido", valor: 27_800, disputaId: null, composicao: { preco: 27_800, comissao: -2_500, taxaPix: -210, liquido: 25_090 } },
    { id: "mov-4097-taxa", data: dataAtras(7), descricao: "Taxa da venda #4097", tipo: "taxa", status: "concluido", valor: -2_710, disputaId: null, composicao: null },
    { id: "mov-4099-venda", data: dataAtras(8), descricao: "Venda #4099 · Teclado mecânico", tipo: "venda", status: "em_analise", valor: 31_500, disputaId: null, composicao: { preco: 31_500, comissao: -2_205, taxaPix: -205, liquido: 29_090 } },
    { id: "mov-4096-estorno", data: dataAtras(10), descricao: "Reembolso da venda #4096", tipo: "ajuste", status: "devolvido", valor: -21_000, disputaId: null, composicao: null },
    { id: "mov-4095-venda", data: dataAtras(12), descricao: "Venda #4095 · Memória DDR4 16 GB", tipo: "venda", status: "concluido", valor: 18_990, disputaId: null, composicao: { preco: 18_990, comissao: -1_519, taxaPix: -190, liquido: 17_281 } },
    { id: "mov-4095-taxa", data: dataAtras(12), descricao: "Taxa da venda #4095", tipo: "taxa", status: "concluido", valor: -1_709, disputaId: null, composicao: null },
    { id: "mov-4094-venda", data: dataAtras(15), descricao: "Venda #4094 · Gabinete Micro ATX", tipo: "venda", status: "concluido", valor: 21_000, disputaId: null, composicao: { preco: 21_000, comissao: -1_680, taxaPix: -210, liquido: 19_110 } },
    { id: "mov-4093-saque", data: dataAtras(19), descricao: "Saque para chave Pix cadastrada", tipo: "saque", status: "pago", valor: -39_900, disputaId: null, composicao: null },
    { id: "mov-4092-venda", data: dataAtras(23), descricao: "Venda #4092 · Memória DDR4 8 GB", tipo: "venda", status: "concluido", valor: 9_900, disputaId: null, composicao: { preco: 9_900, comissao: -792, taxaPix: -190, liquido: 8_918 } },
  ];
}

function saquesOrdenados(token: string): SaqueMock[] {
  return [...conta(token).saques.values()].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
}

function todosLancamentos(token: string): LancamentoCarteira[] {
  const saques = saquesOrdenados(token).map<LancamentoCarteira>((saque) => ({
    id: `mov-${saque.id}`,
    data: saque.criadoEm,
    descricao: "Saque via Pix para chave cadastrada",
    tipo: "saque",
    status: saque.status,
    valor: -saque.valor,
    disputaId: null,
    composicao: null,
  }));
  return [...saques, ...lancamentosBase()];
}

function valoresSaque(token: string) {
  const saques = saquesOrdenados(token);
  const reservado = saques.reduce((total, saque) => total + (saque.status === "falhou" ? 0 : saque.valor), 0);
  const pago = saques.reduce((total, saque) => total + (saque.status === "pago" ? saque.valor : 0), 0);
  return { disponivel: Math.max(0, SALDO_DISPONIVEL_INICIAL - reservado), sacado: SALDO_SACADO_INICIAL + pago };
}

export function mascararChavePixMock(token: string) {
  const cpf = conta(token).cpfPix;
  return cpf ? mascararCpf(cpf) : null;
}

export function cadastrarChavePixMock(token: string, cpf: string) {
  const normalizado = cpf.replace(/\D/g, "");
  if (!cpfValido(normalizado)) throw new ErroCarteira("Não foi possível confirmar um CPF válido nesta conta.", "cpf-nao-validado", 409);
  const atual = conta(token).cpfPix;
  if (atual && atual !== normalizado) throw new ErroCarteira("A chave Pix precisa corresponder ao CPF verificado desta conta.", "chave-cpf-diferente", 409);
  conta(token).cpfPix = normalizado;
  return { estado: "ativa" as const, chavePix: { tipo: "cpf" as const, mascarada: mascararCpf(normalizado) } };
}

export function obterCarteiraMock(token: string, paginaSolicitada: number, verificacao: VerificacaoCarteira): CarteiraResposta {
  const todos = todosLancamentos(token);
  const totalPaginas = Math.max(1, Math.ceil(todos.length / ITENS_POR_PAGINA));
  const pagina = Math.min(Math.max(1, paginaSolicitada), totalPaginas);
  const inicio = (pagina - 1) * ITENS_POR_PAGINA;
  const saldo = valoresSaque(token);
  const chave = conta(token).cpfPix;
  return {
    dadosDemonstracao: true,
    verificacao,
    chavePix: chave ? { tipo: "cpf", mascarada: mascararCpf(chave) } : null,
    saldos: {
      disponivel: saldo.disponivel,
      aLiberar: 96_990,
      previsaoLiberacao: dataFrente(5),
      bloqueadoPorDisputa: 72_500,
      disputaAberta: true,
      sacado: saldo.sacado,
    },
    lancamentos: todos.slice(inicio, inicio + ITENS_POR_PAGINA),
    pagina,
    totalPaginas,
    totalItens: todos.length,
    itensPorPagina: ITENS_POR_PAGINA,
  };
}

export function obterLancamentosCarteiraMock(token: string): LancamentoCarteira[] {
  return todosLancamentos(token);
}

export function solicitarSaqueMock(token: string, valor: number, chaveIdempotencia: string): SaqueResposta {
  const atual = conta(token);
  const existente = atual.saques.get(chaveIdempotencia);
  if (existente) {
    if (existente.valor !== valor) throw new ErroCarteira("Esta solicitação já foi enviada com outro valor.", "idempotencia-conflitante", 409);
    return { id: existente.id, valor: existente.valor, status: existente.status, criadoEm: existente.criadoEm };
  }
  if (!atual.cpfPix) throw new ErroCarteira("Cadastre uma chave Pix antes de solicitar o saque.", "chave-pix-ausente", 409);
  const saldo = valoresSaque(token).disponivel;
  if (valor > saldo) throw new ErroCarteira("O valor informado supera o saldo disponível.", "saldo-insuficiente", 400);
  const saque: SaqueMock = {
    id: randomUUID(),
    valor,
    status: "em_processamento",
    criadoEm: new Date().toISOString(),
    chaveIdempotencia,
  };
  atual.saques.set(chaveIdempotencia, saque);
  return { id: saque.id, valor: saque.valor, status: saque.status, criadoEm: saque.criadoEm };
}
