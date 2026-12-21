import { randomUUID } from "node:crypto";
import { api } from "@/lib/api";
import type { Produto } from "@/lib/types";
import type {
  AcaoProposta,
  AnuncioFixado,
  CheckoutProposta,
  Conversa,
  EntradaProposta,
  Mensagem,
  Proposta,
  ProvedorMensagens,
  ResultadoCompraProposta,
  ResultadoCriacaoProposta,
  ResultadoEnvioMensagem,
} from "./contrato";

type PropostaPrivada = Proposta & { limitePrivadoCentavos: number; pedidoId?: string };
type ConversaPrivada = Omit<Conversa, "propostas"> & { propostas: PropostaPrivada[] };
type BancoMensagens = { conversas: Map<string, ConversaPrivada>; envios: Map<string, ResultadoEnvioMensagem> };

declare global {
  var __seboMensagensMock: Map<string, BancoMensagens> | undefined;
}

const LIMITE_PADRAO_CENTAVOS = 125_000;
const DURACAO_RESERVA_MS = 2 * 60 * 60 * 1000;
const TEXTO_CONTATO_BLOQUEADO = "Por segurança, não compartilhe telefone, e-mail, endereço ou links nesta conversa.";

export class ErroMensagensMock extends Error {
  readonly codigo: string;
  readonly status: number;

  constructor(message: string, codigo = "mensagens-mock", status = 400) {
    super(message);
    this.name = "ErroMensagensMock";
    this.codigo = codigo;
    this.status = status;
  }
}

function bancos(): Map<string, BancoMensagens> {
  globalThis.__seboMensagensMock ??= new Map();
  return globalThis.__seboMensagensMock;
}

function anuncio(produto: Produto): AnuncioFixado {
  return {
    id: produto.id,
    slug: produto.slug,
    titulo: `${produto.marca} ${produto.modelo}`,
    condicao: produto.condicao,
    precoPix: produto.precoPix,
    imagem: produto.imagens[0] ?? null,
    aceitaProposta: produto.aceitaProposta === true || process.env.SEBO_API_MODO?.trim().toLowerCase() !== "http",
  };
}

function mensagem(autor: Mensagem["autor"], texto: string, minutos: number): Mensagem {
  return {
    id: randomUUID(),
    autor,
    texto,
    criadaEm: new Date(Date.now() - minutos * 60_000).toISOString(),
    estado: "enviada",
  };
}

function proposta(
  id: string,
  valorCentavos: number,
  status: Proposta["status"],
  rodada: number,
  validadeHoras: Proposta["validadeHoras"],
  opcoes: { vencida?: boolean; reserva?: boolean } = {},
): PropostaPrivada {
  const criadaEm = new Date(Date.now() - 10 * 60_000).toISOString();
  const expiraEm = new Date(opcoes.vencida ? Date.now() - 60_000 : Date.now() + validadeHoras * 60 * 60_000).toISOString();
  return {
    id,
    valorCentavos,
    status,
    validadeHoras,
    rodada,
    maxRodadas: 3,
    criadaEm,
    expiraEm,
    ...(opcoes.reserva ? { reservaExpiraEm: new Date(Date.now() + DURACAO_RESERVA_MS).toISOString() } : {}),
    limitePrivadoCentavos: LIMITE_PADRAO_CENTAVOS,
  };
}

async function iniciar(token: string): Promise<BancoMensagens> {
  const existente = bancos().get(token);
  if (existente) return existente;

  const [rtx, ssd, psu] = await Promise.all([
    api.buscarPorSlug("nvidia-geforce-rtx-3060-12gb-0007"),
    api.buscarPorSlug("samsung-980-500gb-0062"),
    api.buscarPorSlug("fortrek-ps-500w-0079"),
  ]);
  const modeloRtx = rtx ?? ssd;
  const modeloSsd = ssd ?? rtx;
  const modeloPsu = psu ?? ssd ?? rtx;
  if (!modeloRtx || !modeloSsd || !modeloPsu) throw new ErroMensagensMock("Não foi possível carregar os anúncios de demonstração.", "anuncio-indisponivel", 503);

  const buyer: ConversaPrivada = {
    id: "demo-comprador",
    papelAtual: "comprador",
    interlocutor: "Nanda Garimpa",
    anuncio: anuncio(modeloRtx),
    mensagens: [
      mensagem("vendedor", "Olá! Vi que você se interessou pela RTX 3060. Tem alguma dúvida sobre o anúncio?", 54),
      mensagem("comprador", "A placa está funcionando e acompanha a caixa original?", 43),
      mensagem("vendedor", "Sim. O anúncio informa a condição e os acessórios disponíveis.", 36),
    ],
    propostas: [],
    demonstracao: true,
  };
  const counter: ConversaPrivada = {
    id: "demo-contraproposta",
    papelAtual: "vendedor",
    interlocutor: "Lucas PC",
    anuncio: anuncio(modeloSsd),
    mensagens: [mensagem("comprador", "Enviei uma proposta para este anúncio.", 14)],
    propostas: [proposta("proposta-demo-contraproposta", 132_000, "pendente", 1, 24)],
    demonstracao: true,
  };
  const rounds: ConversaPrivada = {
    id: "demo-rodadas",
    papelAtual: "vendedor",
    interlocutor: "PC do Vale",
    anuncio: anuncio(modeloRtx),
    mensagens: [mensagem("comprador", "Podemos tentar mais uma condição?", 20)],
    propostas: [proposta("proposta-demo-rodadas", 140_000, "pendente", 2, 24)],
    demonstracao: true,
  };
  const accepting: ConversaPrivada = {
    id: "demo-aceite",
    papelAtual: "vendedor",
    interlocutor: "Tech Usado",
    anuncio: anuncio(modeloPsu),
    mensagens: [mensagem("comprador", "Esta é minha proposta final.", 12)],
    propostas: [proposta("proposta-demo-aceite", 145_000, "pendente", 1, 24)],
    demonstracao: true,
  };
  const rejecting: ConversaPrivada = {
    id: "demo-recusa",
    papelAtual: "vendedor",
    interlocutor: "Retro Hardware",
    anuncio: anuncio(modeloSsd),
    mensagens: [mensagem("comprador", "Deixei uma proposta para você analisar.", 8)],
    propostas: [proposta("proposta-demo-recusa", 130_000, "pendente", 1, 24)],
    demonstracao: true,
  };
  const buyerCounter: ConversaPrivada = {
    id: "demo-receber-contraproposta",
    papelAtual: "comprador",
    interlocutor: "Nanda Garimpa",
    anuncio: anuncio(modeloRtx),
    mensagens: [mensagem("vendedor", "Fiz uma contraproposta no anúncio.", 6)],
    propostas: [proposta("proposta-demo-responder", 152_000, "contraproposta", 2, 24)],
    demonstracao: true,
  };
  const acceptedByBuyer: ConversaPrivada = {
    id: "demo-reserva",
    papelAtual: "comprador",
    interlocutor: "Nanda Garimpa",
    anuncio: anuncio(modeloRtx),
    mensagens: [mensagem("vendedor", "Aceitei a condição. A reserva fica disponível por duas horas.", 3)],
    propostas: [proposta("proposta-demo-reserva", 148_000, "aceita", 2, 24, { reserva: true })],
    demonstracao: true,
  };
  const expired: ConversaPrivada = {
    id: "demo-vencida",
    papelAtual: "comprador",
    interlocutor: "PC do Lucas",
    anuncio: anuncio(modeloPsu),
    mensagens: [mensagem("comprador", "Ainda tenho interesse nesta peça.", 240)],
    propostas: [proposta("proposta-demo-vencida", 128_000, "expirada", 1, 24, { vencida: true })],
    demonstracao: true,
  };
  const banco = {
    conversas: new Map([buyer, counter, rounds, accepting, rejecting, buyerCounter, acceptedByBuyer, expired].map((conversa) => [conversa.id, conversa])),
    envios: new Map<string, ResultadoEnvioMensagem>(),
  };
  bancos().set(token, banco);
  return banco;
}

function publica(propostaInterna: PropostaPrivada): Proposta {
  const { limitePrivadoCentavos, pedidoId, ...resultado } = propostaInterna;
  void limitePrivadoCentavos;
  void pedidoId;
  return structuredClone(resultado);
}

function atualizarExpiracao(banco: BancoMensagens): void {
  const agora = Date.now();
  for (const conversa of banco.conversas.values()) {
    conversa.propostas = conversa.propostas.map((item) => {
      if (item.status === "pendente" || item.status === "contraproposta") {
        if (Date.parse(item.expiraEm) <= agora) return { ...item, status: "expirada" };
      }
      if (item.status === "aceita" && item.reservaExpiraEm && Date.parse(item.reservaExpiraEm) <= agora) {
        return { ...item, status: "expirada" };
      }
      return item;
    });
  }
}

function conversaObrigatoria(banco: BancoMensagens, id: string): ConversaPrivada {
  const conversa = banco.conversas.get(id);
  if (!conversa) throw new ErroMensagensMock("Esta conversa não está disponível.", "conversa-nao-encontrada", 404);
  return conversa;
}

function propostaObrigatoria(banco: BancoMensagens, id: string): { conversa: ConversaPrivada; proposta: PropostaPrivada } {
  for (const conversa of banco.conversas.values()) {
    const encontrada = conversa.propostas.find((item) => item.id === id);
    if (encontrada) return { conversa, proposta: encontrada };
  }
  throw new ErroMensagensMock("Esta proposta não está disponível.", "proposta-nao-encontrada", 404);
}

function converter(conversa: ConversaPrivada): Conversa {
  return {
    id: conversa.id,
    papelAtual: conversa.papelAtual,
    interlocutor: conversa.interlocutor,
    anuncio: structuredClone(conversa.anuncio),
    mensagens: structuredClone(conversa.mensagens),
    propostas: conversa.propostas.map(publica),
    demonstracao: true,
  };
}

function contatoDetectado(texto: string): boolean {
  const email = /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i.test(texto);
  const telefone = /(?:\+?55\s*)?(?:\(?\d{2}\)?\s*)9?\d{4}[-\s]?\d{4}\b/.test(texto);
  const link = /\b(?:https?:\/\/|www\.)\S+/i.test(texto);
  return email || telefone || link;
}

function tempoRestante(propostaInterna: PropostaPrivada): string {
  return propostaInterna.reservaExpiraEm ?? propostaInterna.expiraEm;
}

export const provedorMensagensMock: ProvedorMensagens = {
  async listar(token, selecao) {
    const banco = await iniciar(token);
    atualizarExpiracao(banco);
    let selecionada: ConversaPrivada | undefined;
    if (selecao.conversaId) selecionada = banco.conversas.get(selecao.conversaId);
    if (!selecionada && selecao.anuncioId) {
      selecionada = [...banco.conversas.values()].find((item) => item.anuncio.id === selecao.anuncioId);
      if (!selecionada) {
        const produto = await api.buscarPorSlug(selecao.anuncioId);
        const encontrado = produto ?? await api.listar({ porPagina: 500 }).then((resultado) => resultado.itens.find((item) => item.id === selecao.anuncioId) ?? null);
        if (!encontrado) throw new ErroMensagensMock("Este anúncio não está mais disponível para iniciar uma conversa.", "anuncio-nao-encontrado", 404);
        selecionada = {
          id: `conversa-${randomUUID()}`,
          papelAtual: "comprador",
          interlocutor: encontrado.vendedor?.apelido || encontrado.vendedor?.nome || "Vendedor",
          anuncio: anuncio(encontrado),
          mensagens: [],
          propostas: [],
          demonstracao: true,
        };
        banco.conversas.set(selecionada.id, selecionada);
      }
    }
    if (!selecionada) selecionada = banco.conversas.get("demo-comprador");
    const conversas = [...banco.conversas.values()].map(converter);
    return { demonstracao: true, conversas, conversaSelecionadaId: selecionada?.id ?? null };
  },

  async enviar(token, conversaId, texto, chaveIdempotencia) {
    const banco = await iniciar(token);
    const chave = `${conversaId}:${chaveIdempotencia}`;
    const anterior = banco.envios.get(chave);
    if (anterior) return structuredClone(anterior);
    const conversa = conversaObrigatoria(banco, conversaId);
    if (contatoDetectado(texto)) {
      const resultado: ResultadoEnvioMensagem = { estado: "bloqueada", motivo: TEXTO_CONTATO_BLOQUEADO };
      banco.envios.set(chave, resultado);
      return structuredClone(resultado);
    }
    const nova: Mensagem = {
      id: randomUUID(),
      autor: conversa.papelAtual,
      texto,
      criadaEm: new Date().toISOString(),
      estado: "enviada",
    };
    conversa.mensagens.push(nova);
    const resultado: ResultadoEnvioMensagem = { estado: "enviada", mensagem: structuredClone(nova) };
    banco.envios.set(chave, resultado);
    return resultado;
  },

  async propor(token, conversaId, entrada: EntradaProposta): Promise<ResultadoCriacaoProposta> {
    const banco = await iniciar(token);
    const conversa = conversaObrigatoria(banco, conversaId);
    if (conversa.papelAtual !== "comprador") throw new ErroMensagensMock("Só o comprador pode iniciar uma proposta neste anúncio.", "acao-indisponivel", 403);
    if (entrada.valorCentavos < LIMITE_PADRAO_CENTAVOS) {
      return { estado: "abaixo-do-limite", mensagem: "Não foi possível enviar esse valor. Ajuste a proposta e tente novamente." };
    }
    const propostaNova: PropostaPrivada = {
      ...proposta(`proposta-${randomUUID()}`, entrada.valorCentavos, "pendente", 1, entrada.validadeHoras),
      criadaEm: new Date().toISOString(),
      expiraEm: new Date(Date.now() + entrada.validadeHoras * 60 * 60_000).toISOString(),
    };
    conversa.propostas.push(propostaNova);
    return { estado: "criada", proposta: publica(propostaNova) };
  },

  async responder(token, propostaId, entrada: AcaoProposta): Promise<Proposta> {
    const banco = await iniciar(token);
    atualizarExpiracao(banco);
    const { conversa, proposta: atual } = propostaObrigatoria(banco, propostaId);
    if (atual.status !== "pendente" && atual.status !== "contraproposta") {
      throw new ErroMensagensMock("Esta proposta já foi encerrada.", "proposta-encerrada", 409);
    }
    if (entrada.acao === "contrapropor" && entrada.valorCentavos < atual.limitePrivadoCentavos) {
      throw new ErroMensagensMock("Não foi possível enviar esse valor. Ajuste a proposta e tente novamente.", "proposta-fora-da-faixa", 400);
    }
    let atualizada: PropostaPrivada;
    if (entrada.acao === "aceitar") {
      atualizada = { ...atual, status: "aceita", reservaExpiraEm: new Date(Date.now() + DURACAO_RESERVA_MS).toISOString() };
    } else if (entrada.acao === "recusar") {
      atualizada = { ...atual, status: "recusada" };
    } else {
      if (atual.rodada >= atual.maxRodadas) throw new ErroMensagensMock("Esta negociação já chegou ao limite de rodadas.", "limite-rodadas", 409);
      atualizada = {
        ...atual,
        valorCentavos: entrada.valorCentavos,
        validadeHoras: entrada.validadeHoras,
        rodada: atual.rodada + 1,
        status: "contraproposta",
        criadaEm: new Date().toISOString(),
        expiraEm: new Date(Date.now() + entrada.validadeHoras * 60 * 60_000).toISOString(),
        reservaExpiraEm: undefined,
      };
    }
    conversa.propostas = conversa.propostas.map((item) => item.id === propostaId ? atualizada : item);
    return publica(atualizada);
  },

  async checkout(token, propostaId): Promise<CheckoutProposta> {
    const banco = await iniciar(token);
    atualizarExpiracao(banco);
    const { conversa, proposta: item } = propostaObrigatoria(banco, propostaId);
    const liberada = item.status === "aceita" || item.status === "comprada";
    return {
      propostaId,
      status: item.status === "comprada" ? "comprada" : liberada ? "disponivel" : "expirada",
      titulo: conversa.anuncio.titulo,
      imagem: conversa.anuncio.imagem,
      valorCentavos: item.valorCentavos,
      reservaExpiraEm: tempoRestante(item),
      demonstracao: true,
      ...(item.pedidoId ? { pedidoId: item.pedidoId } : {}),
    };
  },

  async comprar(token, propostaId): Promise<ResultadoCompraProposta> {
    const banco = await iniciar(token);
    atualizarExpiracao(banco);
    const { proposta: item } = propostaObrigatoria(banco, propostaId);
    if (item.status === "comprada" && item.pedidoId) {
      return { estado: "comprada", pedidoId: item.pedidoId, valorCentavos: item.valorCentavos, demonstracao: true };
    }
    if (item.status !== "aceita" || !item.reservaExpiraEm || Date.parse(item.reservaExpiraEm) <= Date.now()) {
      throw new ErroMensagensMock("A reserva venceu. Volte à conversa para consultar a proposta.", "reserva-expirada", 409);
    }
    const pedidoId = `demo-pedido-${randomUUID()}`;
    item.status = "comprada";
    item.pedidoId = pedidoId;
    return { estado: "comprada", pedidoId, valorCentavos: item.valorCentavos, demonstracao: true };
  },
};
