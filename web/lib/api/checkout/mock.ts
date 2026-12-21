import "server-only";

import { randomUUID } from "node:crypto";
import { ErroCheckout } from "./erro";
import { api } from "@/lib/api";
import { REGRAS_MOCK } from "@/lib/api/regras";
import { obterSessaoMock } from "@/lib/api/conta/mock";
import type { Produto } from "@/lib/types";
import {
  LIMITES_DISPUTA,
  podeAbrirDisputa,
  podeConfirmarRecebimento,
  validarAnexoDisputa,
  validarEvidenciasPorMotivo,
  type AnexoDisputa,
  type MotivoDisputa,
} from "@/lib/pedido";
import type {
  CotacaoCheckout,
  EntradaPedido,
  GrupoFrete,
  GrupoPedido,
  OpcaoFrete,
  Pedido,
} from "./contrato";

interface CarrinhoMock {
  id: string;
  slugs: string[];
  clienteId?: string;
}

interface BancoMock {
  carrinhos: Map<string, CarrinhoMock>;
  pedidos: Map<string, Pedido & { clienteId?: string }>;
  pedidosPorChave: Map<string, string>;
  carrinhoPorCliente: Map<string, string>;
  anexosDisputa: Map<string, { pedidoId: string; clienteId: string; anexo: AnexoDisputa }>;
}

const ambiente = globalThis as typeof globalThis & { __seboCheckoutMock?: BancoMock };
const PROMOCOES_MOCK = ["BEMVINDO"];
const banco = ambiente.__seboCheckoutMock ??= {
  carrinhos: new Map(),
  pedidos: new Map(),
  pedidosPorChave: new Map(),
  carrinhoPorCliente: new Map(),
  anexosDisputa: new Map(),
};

function erro(mensagem: string, codigo: string, status: number, detalhes?: unknown): never {
  throw new ErroCheckout(mensagem, codigo, status, detalhes);
}

function obterCarrinho(id: string): CarrinhoMock {
  const carrinho = banco.carrinhos.get(id);
  if (!carrinho) return erro("O carrinho expirou. Atualize a página para continuar.", "carrinho-expirado", 404);
  return carrinho;
}

function vendedorDo(produto: Produto) {
  if (produto.vendedor) return { id: produto.vendedor.id, nome: produto.vendedor.nome };
  const soma = [...produto.slug].reduce((total, caractere) => total + caractere.charCodeAt(0), 0);
  const numero = soma % 2 + 1;
  return { id: `vendedor-mock-${numero}`, nome: `Vendedor ${numero}` };
}

async function produtosDo(carrinho: CarrinhoMock): Promise<Produto[]> {
  const produtos = await Promise.all(carrinho.slugs.map((slug) => api.buscarPorSlug(slug)));
  return produtos.filter((produto): produto is Produto => produto !== null);
}

function agrupar(produtos: Produto[]) {
  const grupos = new Map<string, { id: string; nome: string; itens: Produto[] }>();
  for (const produto of produtos) {
    const vendedor = vendedorDo(produto);
    const grupo = grupos.get(vendedor.id) ?? { id: vendedor.id, nome: vendedor.nome, itens: [] };
    grupo.itens.push(produto);
    grupos.set(vendedor.id, grupo);
  }
  return [...grupos.values()];
}

export async function criarCarrinhoMock(): Promise<string> {
  const id = `cart_mock_${randomUUID()}`;
  banco.carrinhos.set(id, { id, slugs: [] });
  return id;
}

export async function lerCarrinhoMock(id: string) {
  const carrinho = obterCarrinho(id);
  const itens = await produtosDo(carrinho);
  return {
    id,
    itens,
    subtotal: itens.filter((item) => item.status === "disponivel").reduce((soma, item) => soma + item.preco, 0),
    disponiveis: itens.filter((item) => item.status === "disponivel").map((item) => item.slug),
    vendedores: agrupar(itens).map((grupo) => ({ id: grupo.id, nome: grupo.nome, quantidade: grupo.itens.length })),
  };
}

export async function alterarItensMock(id: string, acao: "adicionar" | "remover" | "substituir", slugs: string[]) {
  const carrinho = obterCarrinho(id);
  if (slugs.length > 30 || slugs.some((slug) => slug.length > 160)) {
    return erro("O carrinho tem itens demais.", "carrinho-limite", 400);
  }
  const conhecidos = await Promise.all(slugs.map((slug) => api.buscarPorSlug(slug)));
  if (conhecidos.some((produto) => !produto)) return erro("Uma das peças não existe mais.", "produto-nao-encontrado", 404);

  if (acao === "substituir") {
    carrinho.slugs = [...new Set([...carrinho.slugs, ...slugs])];
  } else if (acao === "adicionar") {
    carrinho.slugs = [...new Set([...carrinho.slugs, ...slugs])];
  } else {
    const remover = new Set(slugs);
    carrinho.slugs = carrinho.slugs.filter((slug) => !remover.has(slug));
  }
  return lerCarrinhoMock(id);
}

export async function cotarFreteProdutoMock(slug: string, cep: string) {
  const produto = await api.buscarPorSlug(slug);
  if (!produto) return erro("Essa peça não está no catálogo.", "produto-nao-encontrado", 404);
  const vendedor = vendedorDo(produto);
  return {
    grupos: [{
      id: vendedor.id,
      vendedorId: vendedor.id,
      vendedorNome: vendedor.nome,
      slugs: [produto.slug],
      opcoes: opcoesFrete(cep, vendedor.id, 0),
    }],
  };
}

function opcoesFrete(cep: string, grupoId: string, indice: number): OpcaoFrete[] {
  if (cep === "99999999") return [];
  const variacao = [...cep].reduce((total, digito) => total + Number(digito), 0) % 4;
  const normal = 1290 + variacao * 100 + indice * 300;
  return [
    { id: `${grupoId}-economico`, nome: "Econômico", prazo: "7 a 10 dias úteis", valor: normal },
    { id: `${grupoId}-expresso`, nome: "Expresso", prazo: "2 a 4 dias úteis", valor: normal + 1700 },
  ];
}

function cotarParcelas(total: number): CotacaoCheckout["parcelas"] {
  return REGRAS_MOCK.parcelas.map((regra) => {
    const valor = Math.ceil((total * (1 + regra.taxaJuros)) / regra.quantidade);
    return {
      quantidade: regra.quantidade,
      valor,
      taxaJuros: regra.taxaJuros,
      total: valor * regra.quantidade,
    };
  });
}

export async function cotarCheckoutMock(
  carrinhoId: string,
  entrada: Pick<EntradaPedido, "pagamento" | "cupom" | "fretes"> & { cep: string },
): Promise<CotacaoCheckout> {
  const carrinho = obterCarrinho(carrinhoId);
  const itens = await produtosDo(carrinho);
  const indisponiveis = itens.filter((item) => item.status !== "disponivel");
  const disponiveis = itens.filter((item) => item.status === "disponivel");
  const gruposBase = agrupar(disponiveis);
  const grupos: GrupoFrete[] = gruposBase.map((grupo, indice) => {
    const opcoes = opcoesFrete(entrada.cep, grupo.id, indice);
    const solicitada = entrada.fretes[grupo.id];
    const selecionada = opcoes.some((opcao) => opcao.id === solicitada)
      ? solicitada
      : opcoes.length === 1 ? opcoes[0].id : undefined;
    return {
      id: grupo.id,
      vendedorId: grupo.id,
      vendedorNome: grupo.nome,
      slugs: grupo.itens.map((item) => item.slug),
      opcoes,
      ...(opcoes.some((opcao) => opcao.id === selecionada) ? { selecionada } : {}),
    };
  });
  const fretesComSelecao = grupos.every((grupo) => !!grupo.selecionada);
  const semOpcoes = grupos.some((grupo) => grupo.opcoes.length === 0);
  const subtotalTabela = disponiveis.reduce((soma, item) => soma + item.preco, 0);
  const subtotalPagamento = entrada.pagamento === "pix"
    ? disponiveis.reduce((soma, item) => soma + item.precoPix, 0)
    : subtotalTabela;
  const descontoPix = entrada.pagamento === "pix" ? subtotalTabela - subtotalPagamento : 0;
  let descontoCupom = 0;
  let cupom: CotacaoCheckout["cupom"];
  if (entrada.cupom) {
    if (!PROMOCOES_MOCK.includes(entrada.cupom.trim().toUpperCase())) {
      return erro("Esse cupom não existe ou já venceu. Confira o código.", "cupom-invalido", 422);
    }
    cupom = { codigo: "BEMVINDO", descricao: "R$ 20 de desconto" };
    descontoCupom = Math.min(2000, subtotalPagamento);
  }
  const frete = fretesComSelecao && !semOpcoes
    ? grupos.reduce((soma, grupo) => soma + (grupo.opcoes.find((opcao) => opcao.id === grupo.selecionada)?.valor ?? 0), 0)
    : null;
  const desconto = descontoPix + descontoCupom;
  const total = frete === null ? null : Math.max(0, subtotalTabela + frete - desconto);
  const meiosDisponiveis = REGRAS_MOCK.meiosPagamento;
  if (!meiosDisponiveis.includes(entrada.pagamento)) {
    return erro("Essa forma de pagamento está indisponível.", "pagamento-indisponivel", 409);
  }

  return {
    carrinhoId,
    itens: disponiveis,
    indisponiveis,
    grupos,
    pagamento: entrada.pagamento,
    ...(cupom ? { cupom } : {}),
    promocoesAtivas: PROMOCOES_MOCK.length > 0,
    meiosDisponiveis,
    cartaoDisponivel: false,
    totais: { subtotal: subtotalTabela, frete, desconto, total },
    parcelas: total === null ? [] : cotarParcelas(subtotalTabela + (frete ?? 0)),
    pronta: disponiveis.length > 0 && indisponiveis.length === 0 && fretesComSelecao && !semOpcoes && total !== null,
  };
}

function vencimentoBoleto(data: Date, diasUteis: number) {
  const resultado = new Date(data);
  let restantes = diasUteis;
  while (restantes > 0) {
    resultado.setDate(resultado.getDate() + 1);
    if (resultado.getDay() !== 0 && resultado.getDay() !== 6) restantes -= 1;
  }
  return resultado.toISOString();
}

export async function criarPedidoMock(
  carrinhoId: string,
  entrada: EntradaPedido,
  chaveIdempotencia: string,
  clienteId?: string,
): Promise<Pedido> {
  const chave = chaveIdempotencia;
  const pedidoExistente = banco.pedidosPorChave.get(chave);
  if (pedidoExistente) {
    const encontrado = banco.pedidos.get(pedidoExistente);
    if (encontrado) return encontrado;
  }

  const cotacao = await cotarCheckoutMock(carrinhoId, {
    pagamento: entrada.pagamento,
    cupom: entrada.cupom,
    fretes: entrada.fretes,
    cep: entrada.endereco.cep.replace(/\D/g, ""),
  });
  if (cotacao.indisponiveis.length) {
    return erro("Uma ou mais peças ficaram indisponíveis durante o checkout. Atualizamos seu carrinho.", "itens-indisponiveis", 409, {
      slugs: cotacao.indisponiveis.map((item) => item.slug),
    });
  }
  if (!cotacao.pronta || cotacao.totais.total === null) {
    return erro("Escolha uma opção de entrega para cada vendedor antes de continuar.", "frete-incompleto", 422);
  }
  const pedidoConcorrente = banco.pedidosPorChave.get(chave);
  if (pedidoConcorrente) {
    const encontrado = banco.pedidos.get(pedidoConcorrente);
    if (encontrado) return encontrado;
  }
  if (entrada.pagamento === "cartao") {
    return erro("Cartão temporariamente indisponível: o gateway ainda não foi configurado.", "gateway-indisponivel", 409);
  }

  const data = new Date();
  const id = `ped_${randomUUID()}`;
  const itens = cotacao.itens.map((produto) => {
    const vendedor = vendedorDo(produto);
    return {
      slug: produto.slug,
      nome: `${produto.marca} ${produto.modelo}`,
      valor: entrada.pagamento === "pix" ? produto.precoPix : produto.preco,
      vendedorId: vendedor.id,
      vendedorNome: vendedor.nome,
    };
  });
  const grupos: GrupoPedido[] = cotacao.grupos.map((grupo) => {
    const opcao = grupo.opcoes.find((item) => item.id === grupo.selecionada)!;
    return {
      id: grupo.id,
      vendedorId: grupo.vendedorId,
      vendedorNome: grupo.vendedorNome,
      itens: itens.filter((item) => item.vendedorId === grupo.vendedorId),
      frete: opcao.valor,
      prazoFrete: opcao.prazo,
    };
  });
  const pedido: Pedido = {
    id,
    criadoEm: data.toISOString(),
    demonstracao: true,
    pagamento: entrada.pagamento,
    statusPagamento: "aguardando",
    acompanhamento: {
      estado: "aguardando_pagamento",
      historico: [{ estado: "aguardando_pagamento", ocorridoEm: data.toISOString() }],
      prazoContestacaoAte: null,
      podeConfirmarRecebimento: false,
      podeAbrirDisputa: false,
    },
    itens,
    grupos,
    totais: cotacao.totais,
    email: entrada.email,
    nome: entrada.nome,
    endereco: entrada.endereco,
    ...(entrada.cupom ? { cupom: entrada.cupom } : {}),
    ...(entrada.parcela ? { parcelas: entrada.parcela } : {}),
    ...(entrada.pagamento === "pix" ? {
      pix: {
        copiaECola: `00020101021226880014BR.GOV.BCB.PIX0136sebo-demo-${id}5204000053039865802BR5915SEBO DE HARDWARE6009SAO PAULO62070503***6304DEMO`,
        qrCode: `00020101021226880014BR.GOV.BCB.PIX0136sebo-demo-${id}5204000053039865802BR5915SEBO DE HARDWARE6009SAO PAULO62070503***6304DEMO`,
        expiraEm: new Date(data.getTime() + REGRAS_MOCK.expiracaoPixHoras * 60 * 60 * 1000).toISOString(),
      },
    } : {}),
    ...(entrada.pagamento === "boleto" ? {
      boleto: {
        linhaDigitavel: "00000.00000 00000.000000 00000.000000 0 00000000000000",
        venceEm: vencimentoBoleto(data, REGRAS_MOCK.vencimentoBoletoDiasUteis),
        pdfUrl: `/api/pedidos/${encodeURIComponent(id)}/boleto.pdf`,
      },
    } : {}),
  };
  banco.pedidos.set(id, clienteId ? { ...pedido, clienteId } : pedido);
  banco.pedidosPorChave.set(chave, id);
  obterCarrinho(carrinhoId).slugs = [];
  return pedido;
}

export async function obterPedidoMock(id: string): Promise<Pedido> {
  const registro = banco.pedidos.get(id);
  if (!registro) return erro("Não encontramos esse pedido.", "pedido-nao-encontrado", 404);
  const pedido: Pedido = {
    id: registro.id,
    criadoEm: registro.criadoEm,
    demonstracao: registro.demonstracao,
    pagamento: registro.pagamento,
    statusPagamento: registro.statusPagamento,
    ...(registro.acompanhamento ? { acompanhamento: registro.acompanhamento } : {}),
    itens: registro.itens,
    grupos: registro.grupos,
    totais: registro.totais,
    email: registro.email,
    nome: registro.nome,
    endereco: registro.endereco,
    ...(registro.cupom ? { cupom: registro.cupom } : {}),
    ...(registro.parcelas ? { parcelas: registro.parcelas } : {}),
    ...(registro.pix ? { pix: registro.pix } : {}),
    ...(registro.boleto ? { boleto: registro.boleto } : {}),
  };
  if (pedido.statusPagamento === "aguardando" && pedido.pix && Date.now() >= Date.parse(pedido.pix.expiraEm)) {
    const atualizado = { ...registro, statusPagamento: "expirado" as const };
    banco.pedidos.set(id, atualizado);
    pedido.statusPagamento = atualizado.statusPagamento;
  }
  return pedido;
}

export async function regenerarPixMock(id: string): Promise<Pedido> {
  const pedido = await obterPedidoMock(id);
  if (pedido.pagamento !== "pix" || pedido.statusPagamento === "pago") {
    return erro("Não dá para gerar outro Pix para este pedido.", "pix-nao-disponivel", 409);
  }
  const expiraEm = new Date(Date.now() + REGRAS_MOCK.expiracaoPixHoras * 60 * 60 * 1000).toISOString();
  const copiaECola = `00020101021226880014BR.GOV.BCB.PIX0136sebo-demo-${id}-${Date.now()}5204000053039865802BR5915SEBO DE HARDWARE6009SAO PAULO62070503***6304DEMO`;
  pedido.pix = { copiaECola, qrCode: copiaECola, expiraEm };
  pedido.statusPagamento = "aguardando";
  const clienteId = banco.pedidos.get(id)?.clienteId;
  banco.pedidos.set(id, clienteId ? { ...pedido, clienteId } : pedido);
  return pedido;
}

export async function associarCarrinhoMock(carrinhoId: string, token: string) {
  const usuario = obterSessaoMock(token);
  if (!usuario) return erro("Entre novamente para mesclar o carrinho.", "nao-autenticado", 401);
  const carrinho = obterCarrinho(carrinhoId);
  const outroId = banco.carrinhoPorCliente.get(usuario.id);
  if (outroId && outroId !== carrinhoId) {
    const outro = banco.carrinhos.get(outroId);
    if (outro) carrinho.slugs = [...new Set([...outro.slugs, ...carrinho.slugs])];
  }
  carrinho.clienteId = usuario.id;
  banco.carrinhoPorCliente.set(usuario.id, carrinhoId);
  return lerCarrinhoMock(carrinhoId);
}

export async function listarPedidosMock(clienteId: string): Promise<Pedido[]> {
  const ids = [...banco.pedidos.values()]
    .filter((pedido) => pedido.clienteId === clienteId)
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    .map((pedido) => pedido.id);
  return Promise.all(ids.map((id) => obterPedidoMock(id)));
}

export async function obterPedidoContaMock(id: string, clienteId: string): Promise<Pedido> {
  const registro = banco.pedidos.get(id);
  if (!registro || registro.clienteId !== clienteId) return erro("Não encontramos esse pedido na sua conta.", "pedido-nao-encontrado", 404);
  return obterPedidoMock(id);
}

function pedidoDoCliente(id: string, clienteId: string): Pedido & { clienteId?: string } {
  const pedido = banco.pedidos.get(id);
  if (!pedido || pedido.clienteId !== clienteId) return erro("Não encontramos esse pedido na sua conta.", "pedido-nao-encontrado", 404);
  return pedido;
}

function disputaPermitida(pedido: Pedido): void {
  if (!podeAbrirDisputa(pedido)) {
    return erro("A disputa só pode ser aberta para um pedido entregue e dentro do prazo de contestação.", "disputa-fora-do-prazo", 409);
  }
}

export async function confirmarRecebimentoPedidoMock(id: string, clienteId: string): Promise<Pedido> {
  const registro = pedidoDoCliente(id, clienteId);
  const pedido = await obterPedidoContaMock(id, clienteId);
  if (!podeConfirmarRecebimento(pedido)) {
    return erro("Só é possível confirmar o recebimento de um pedido entregue.", "recebimento-indisponivel", 409);
  }
  const agora = new Date().toISOString();
  const acompanhamento = pedido.acompanhamento!;
  const atualizado: Pedido = {
    ...pedido,
    acompanhamento: {
      ...acompanhamento,
      estado: "concluido",
      historico: [...acompanhamento.historico, { estado: "concluido", ocorridoEm: agora }],
      podeConfirmarRecebimento: false,
      podeAbrirDisputa: false,
    },
  };
  banco.pedidos.set(id, { ...atualizado, clienteId: registro.clienteId });
  return atualizado;
}

export async function enviarAnexoDisputaPedidoMock(
  id: string,
  clienteId: string,
  arquivo: Pick<File, "name" | "type" | "size">,
): Promise<AnexoDisputa> {
  const registro = pedidoDoCliente(id, clienteId);
  const pedido = await obterPedidoContaMock(id, clienteId);
  disputaPermitida(pedido);
  const erroArquivo = validarAnexoDisputa(arquivo);
  if (erroArquivo) return erro(erroArquivo, "anexo-invalido", 400);
  const pendentes = [...banco.anexosDisputa.values()].filter((item) => item.pedidoId === id && item.clienteId === clienteId);
  if (pendentes.length >= LIMITES_DISPUTA.maxArquivos) return erro("A disputa aceita até 5 arquivos.", "limite-anexos", 400);
  const nome = arquivo.name.split(/[\\/]/).at(-1)?.replace(/[\u0000-\u001f]/g, "").slice(0, 180) || "arquivo";
  const anexo: AnexoDisputa = { id: randomUUID(), nome, tipo: arquivo.type, tamanho: arquivo.size };
  banco.anexosDisputa.set(anexo.id, { pedidoId: id, clienteId: registro.clienteId!, anexo });
  return anexo;
}

export async function removerAnexoDisputaPedidoMock(id: string, clienteId: string, anexoId: string): Promise<void> {
  pedidoDoCliente(id, clienteId);
  const registro = banco.anexosDisputa.get(anexoId);
  if (!registro || registro.pedidoId !== id || registro.clienteId !== clienteId) {
    return erro("Não encontramos esse anexo nesta disputa.", "anexo-nao-encontrado", 404);
  }
  banco.anexosDisputa.delete(anexoId);
}

export async function abrirDisputaPedidoMock(
  id: string,
  clienteId: string,
  entrada: { motivo: MotivoDisputa; descricao: string; anexos: Pick<AnexoDisputa, "id" | "tipo">[]; avisosConfirmados: true },
): Promise<Pedido> {
  const registro = pedidoDoCliente(id, clienteId);
  const pedido = await obterPedidoContaMock(id, clienteId);
  disputaPermitida(pedido);
  const descricao = entrada.descricao.trim();
  if (descricao.length < 10 || descricao.length > LIMITES_DISPUTA.maxDescricao) {
    return erro("Descreva o problema em 10 a 2.000 caracteres.", "descricao-invalida", 400);
  }
  if (entrada.anexos.length > LIMITES_DISPUTA.maxArquivos || new Set(entrada.anexos.map((anexo) => anexo.id)).size !== entrada.anexos.length) {
    return erro("A disputa aceita até 5 arquivos diferentes.", "limite-anexos", 400);
  }
  const anexos = entrada.anexos.map((anexoEntrada) => {
    const salvo = banco.anexosDisputa.get(anexoEntrada.id);
    if (!salvo || salvo.pedidoId !== id || salvo.clienteId !== clienteId) {
      return erro("Um dos anexos não pertence a este pedido.", "anexo-nao-encontrado", 404);
    }
    if (salvo.anexo.tipo !== anexoEntrada.tipo) return erro("Um dos anexos mudou de formato. Envie o arquivo novamente.", "anexo-invalido", 400);
    return salvo.anexo;
  });
  const erroEvidencias = validarEvidenciasPorMotivo(entrada.motivo, anexos);
  if (erroEvidencias) return erro(erroEvidencias, "evidencia-incompleta", 400);
  const agora = new Date().toISOString();
  const acompanhamento = pedido.acompanhamento!;
  const atualizado: Pedido = {
    ...pedido,
    acompanhamento: {
      ...acompanhamento,
      estado: "em_disputa",
      historico: [...acompanhamento.historico, { estado: "em_disputa", ocorridoEm: agora, motivo: "A disputa foi enviada." }],
      podeConfirmarRecebimento: false,
      podeAbrirDisputa: false,
      disputa: { estado: "aberta", criadaEm: agora, motivo: entrada.motivo, descricao, anexos },
    },
  };
  for (const anexo of entrada.anexos) banco.anexosDisputa.delete(anexo.id);
  banco.pedidos.set(id, { ...atualizado, clienteId: registro.clienteId });
  return atualizado;
}

export async function pdfBoletoMock(id: string): Promise<Uint8Array> {
  const pedido = await obterPedidoMock(id);
  if (!pedido.boleto) return erro("Este pedido não tem boleto.", "boleto-nao-disponivel", 404);
  const linhas = [
    "SEBO DE HARDWARE - BOLETO DE DEMONSTRACAO",
    `PEDIDO ${pedido.id}`,
    `VALOR R$ ${(pedido.totais.total ?? 0) / 100}`,
    `LINHA ${pedido.boleto.linhaDigitavel}`,
    "ESTE DOCUMENTO E UMA SIMULACAO. NAO PAGAR.",
  ];
  const texto = linhas.map((linha, indice) => `BT /F1 12 Tf 50 ${760 - indice * 24} Td (${linha.replace(/[\\()]/g, "\\$&")}) Tj ET`).join("\n");
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${texto.length} >>\nstream\n${texto}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let indice = 0; indice < objetos.length; indice++) {
    offsets.push(pdf.length);
    pdf += `${indice + 1} 0 obj\n${objetos[indice]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}
