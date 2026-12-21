import "server-only";

import type { CarteiraResposta, LancamentoCarteira } from "./contrato";

const ITENS_POR_PAGINA = 5;

function dataAtras(dias: number) {
  const data = new Date();
  data.setDate(data.getDate() - dias);
  data.setHours(12, 0, 0, 0);
  return data.toISOString();
}

function lancamentos(): LancamentoCarteira[] {
  return [
    { id: "mov-4102-venda", data: dataAtras(1), descricao: "Venda #4102 · Processador AMD Ryzen 5", tipo: "venda", status: "em_analise", valor: 42_500, disputaId: null },
    { id: "mov-4098-disputa", data: dataAtras(2), descricao: "Venda #4098 · Radeon RX 6600", tipo: "venda", status: "bloqueado", valor: 72_500, disputaId: "disputa-4098" },
    { id: "mov-4101-venda", data: dataAtras(4), descricao: "Venda #4101 · SSD SATA 480 GB", tipo: "venda", status: "em_analise", valor: 22_990, disputaId: null },
    { id: "mov-4097-venda", data: dataAtras(7), descricao: "Venda #4097 · Fonte 650 W 80 Plus Bronze", tipo: "venda", status: "concluido", valor: 27_800, disputaId: null },
    { id: "mov-4097-taxa", data: dataAtras(7), descricao: "Taxa da venda #4097", tipo: "taxa", status: "concluido", valor: -2_780, disputaId: null },
    { id: "mov-4099-venda", data: dataAtras(8), descricao: "Venda #4099 · Teclado mecânico", tipo: "venda", status: "em_analise", valor: 31_500, disputaId: null },
    { id: "mov-4096-estorno", data: dataAtras(10), descricao: "Reembolso da venda #4096", tipo: "ajuste", status: "devolvido", valor: -21_000, disputaId: null },
    { id: "mov-4095-venda", data: dataAtras(12), descricao: "Venda #4095 · Memória DDR4 16 GB", tipo: "venda", status: "concluido", valor: 18_990, disputaId: null },
    { id: "mov-4095-taxa", data: dataAtras(12), descricao: "Taxa da venda #4095", tipo: "taxa", status: "concluido", valor: -1_899, disputaId: null },
    { id: "mov-4094-venda", data: dataAtras(15), descricao: "Venda #4094 · Gabinete Micro ATX", tipo: "venda", status: "concluido", valor: 21_000, disputaId: null },
    { id: "mov-4093-saque", data: dataAtras(19), descricao: "Saque para chave Pix cadastrada", tipo: "saque", status: "concluido", valor: -39_900, disputaId: null },
    { id: "mov-4092-venda", data: dataAtras(23), descricao: "Venda #4092 · Memória DDR4 8 GB", tipo: "venda", status: "concluido", valor: 9_900, disputaId: null },
  ];
}

export function obterCarteiraMock(paginaSolicitada: number): CarteiraResposta {
  const todos = lancamentos();
  const totalPaginas = Math.max(1, Math.ceil(todos.length / ITENS_POR_PAGINA));
  const pagina = Math.min(Math.max(1, paginaSolicitada), totalPaginas);
  const inicio = (pagina - 1) * ITENS_POR_PAGINA;
  return {
    dadosDemonstracao: true,
    saldos: {
      disponivel: 68_710,
      emAnalise: 96_990,
      bloqueadoPorDisputa: 72_500,
      disputaAberta: true,
    },
    lancamentos: todos.slice(inicio, inicio + ITENS_POR_PAGINA),
    pagina,
    totalPaginas,
    totalItens: todos.length,
    itensPorPagina: ITENS_POR_PAGINA,
  };
}
