import { ErroContaHttp, requisitarContaBack } from "@/lib/api/conta/http";
import type {
  AcaoProposta,
  AnuncioFixado,
  CaixaMensagens,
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

type Objeto = Record<string, unknown>;

function objeto(valor: unknown, mensagem: string): Objeto {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) throw new ErroContaHttp(mensagem, "resposta-invalida", 502);
  return valor as Objeto;
}

function texto(valor: unknown, mensagem: string): string {
  if (typeof valor !== "string" || !valor.trim()) throw new ErroContaHttp(mensagem, "resposta-invalida", 502);
  return valor;
}

function numero(valor: unknown, mensagem: string): number {
  if (typeof valor !== "number" || !Number.isFinite(valor)) throw new ErroContaHttp(mensagem, "resposta-invalida", 502);
  return valor;
}

function mapearAnuncio(valor: unknown): AnuncioFixado {
  const entrada = objeto(valor, "A API devolveu um anúncio inválido para a conversa.");
  return {
    id: texto(entrada.id, "A API não devolveu o identificador do anúncio."),
    slug: texto(entrada.handle, "A API não devolveu o endereço do anúncio."),
    titulo: texto(entrada.title, "A API não devolveu o nome do anúncio."),
    condicao: texto(entrada.condition, "A API não devolveu a condição do anúncio."),
    precoPix: numero(entrada.price_pix_centavos, "A API não devolveu o preço do anúncio."),
    imagem: typeof entrada.image === "string" ? entrada.image : null,
    aceitaProposta: entrada.accepts_proposals === true,
  };
}

function mapearMensagem(valor: unknown): Mensagem {
  const entrada = objeto(valor, "A API devolveu uma mensagem inválida.");
  const autor = entrada.author === "buyer" ? "comprador" : entrada.author === "seller" ? "vendedor" : null;
  if (!autor) throw new ErroContaHttp("A API devolveu o autor da mensagem em formato inválido.", "resposta-invalida", 502);
  return {
    id: texto(entrada.id, "A API não devolveu o identificador da mensagem."),
    autor,
    texto: texto(entrada.body, "A API não devolveu o texto da mensagem."),
    criadaEm: texto(entrada.created_at, "A API não devolveu a data da mensagem."),
    estado: "enviada",
  };
}

function mapearProposta(valor: unknown): Proposta {
  const entrada = objeto(valor, "A API devolveu uma proposta inválida.");
  const status = ["pendente", "contraproposta", "aceita", "recusada", "expirada", "comprada"].includes(String(entrada.status))
    ? entrada.status as Proposta["status"]
    : null;
  const validadeHoras = entrada.validity_hours === 48 ? 48 : entrada.validity_hours === 24 ? 24 : null;
  if (!status || !validadeHoras) throw new ErroContaHttp("A API devolveu o estado da proposta em formato inválido.", "resposta-invalida", 502);
  const rodada = numero(entrada.round, "A API não devolveu o número da rodada.");
  if (!Number.isInteger(rodada) || rodada < 1 || rodada > 3) throw new ErroContaHttp("A API devolveu uma rodada inválida.", "resposta-invalida", 502);
  return {
    id: texto(entrada.id, "A API não devolveu o identificador da proposta."),
    valorCentavos: numero(entrada.amount_centavos, "A API não devolveu o valor da proposta."),
    status,
    validadeHoras,
    rodada,
    maxRodadas: 3,
    criadaEm: texto(entrada.created_at, "A API não devolveu a data da proposta."),
    expiraEm: texto(entrada.expires_at, "A API não devolveu a validade da proposta."),
    ...(typeof entrada.reserved_until === "string" ? { reservaExpiraEm: entrada.reserved_until } : {}),
  };
}

function mapearConversa(valor: unknown): Conversa {
  const entrada = objeto(valor, "A API devolveu uma conversa inválida.");
  const papelAtual = entrada.current_role === "buyer" ? "comprador" : entrada.current_role === "seller" ? "vendedor" : null;
  if (!papelAtual) throw new ErroContaHttp("A API devolveu o participante atual em formato inválido.", "resposta-invalida", 502);
  const participante = objeto(entrada.counterpart, "A API não devolveu o participante da conversa.");
  if (!Array.isArray(entrada.messages) || !Array.isArray(entrada.proposals)) throw new ErroContaHttp("A API devolveu listas de conversa inválidas.", "resposta-invalida", 502);
  return {
    id: texto(entrada.id, "A API não devolveu o identificador da conversa."),
    papelAtual,
    interlocutor: texto(participante.name, "A API não devolveu o nome público do participante."),
    anuncio: mapearAnuncio(entrada.listing),
    mensagens: entrada.messages.map(mapearMensagem),
    propostas: entrada.proposals.map(mapearProposta),
    demonstracao: false,
  };
}

function mapearCaixa(valor: unknown): CaixaMensagens {
  const entrada = objeto(valor, "A API devolveu a caixa de mensagens em formato inválido.");
  if (!Array.isArray(entrada.conversations)) throw new ErroContaHttp("A API não devolveu a lista de conversas.", "resposta-invalida", 502);
  return {
    demonstracao: false,
    conversas: entrada.conversations.map(mapearConversa),
    conversaSelecionadaId: typeof entrada.selected_conversation_id === "string" ? entrada.selected_conversation_id : null,
  };
}

function mapearEnvio(valor: unknown): ResultadoEnvioMensagem {
  const entrada = objeto(valor, "A API devolveu o resultado do envio em formato inválido.");
  if (entrada.status === "blocked") {
    return { estado: "bloqueada", motivo: texto(entrada.reason, "A API bloqueou a mensagem, mas não devolveu o motivo.") };
  }
  if (entrada.status !== "sent") throw new ErroContaHttp("A API devolveu um estado de mensagem inválido.", "resposta-invalida", 502);
  return { estado: "enviada", mensagem: mapearMensagem(entrada.message) };
}

function mapearCriacaoProposta(valor: unknown): ResultadoCriacaoProposta {
  const entrada = objeto(valor, "A API devolveu o resultado da proposta em formato inválido.");
  if (entrada.status === "below_floor") {
    return { estado: "abaixo-do-limite", mensagem: texto(entrada.message, "Não foi possível enviar esse valor. Ajuste a proposta e tente novamente.") };
  }
  if (entrada.status !== "created") throw new ErroContaHttp("A API devolveu um estado de proposta inválido.", "resposta-invalida", 502);
  return { estado: "criada", proposta: mapearProposta(entrada.proposal) };
}

function mapearCheckout(valor: unknown): CheckoutProposta {
  const entrada = objeto(valor, "A API devolveu a reserva em formato inválido.");
  const status = entrada.status === "available" ? "disponivel" : entrada.status === "expired" ? "expirada" : entrada.status === "purchased" ? "comprada" : null;
  if (!status) throw new ErroContaHttp("A API devolveu o estado da reserva em formato inválido.", "resposta-invalida", 502);
  return {
    propostaId: texto(entrada.proposal_id, "A API não devolveu o identificador da proposta."),
    status,
    titulo: texto(entrada.listing_title, "A API não devolveu o anúncio da proposta."),
    imagem: typeof entrada.image === "string" ? entrada.image : null,
    valorCentavos: numero(entrada.amount_centavos, "A API não devolveu o valor combinado."),
    reservaExpiraEm: texto(entrada.reserved_until, "A API não devolveu o prazo da reserva."),
    demonstracao: false,
    ...(typeof entrada.order_id === "string" ? { pedidoId: entrada.order_id } : {}),
  };
}

function mapearCompra(valor: unknown): ResultadoCompraProposta {
  const entrada = objeto(valor, "A API devolveu a confirmação em formato inválido.");
  if (entrada.status !== "purchased") throw new ErroContaHttp("A API não confirmou a compra da proposta.", "resposta-invalida", 502);
  return {
    estado: "comprada",
    pedidoId: texto(entrada.order_id, "A API não devolveu o pedido."),
    valorCentavos: numero(entrada.amount_centavos, "A API não devolveu o preço combinado."),
    demonstracao: false,
  };
}

/** Respostas são allowlisted: campos internos, inclusive o piso, nunca passam ao navegador. */
export const provedorMensagensHttp: ProvedorMensagens = {
  async listar(token, selecao) {
    const query = new URLSearchParams();
    if (selecao.conversaId) query.set("conversation_id", selecao.conversaId);
    if (selecao.anuncioId) query.set("offer_id", selecao.anuncioId);
    const sufixo = query.toString();
    const resposta = await requisitarContaBack<unknown>(`store/conversations${sufixo ? `?${sufixo}` : ""}`, { token });
    return mapearCaixa(resposta);
  },
  async enviar(token, conversaId, body, chaveIdempotencia) {
    const resposta = await requisitarContaBack<unknown>(`store/conversations/${encodeURIComponent(conversaId)}/messages`, {
      token,
      metodo: "POST",
      corpo: { body, idempotency_key: chaveIdempotencia },
    });
    return mapearEnvio(resposta);
  },
  async propor(token, conversaId, entrada: EntradaProposta) {
    const resposta = await requisitarContaBack<unknown>(`store/conversations/${encodeURIComponent(conversaId)}/proposals`, {
      token,
      metodo: "POST",
      corpo: { amount_centavos: entrada.valorCentavos, expires_in_hours: entrada.validadeHoras },
    });
    return mapearCriacaoProposta(resposta);
  },
  async responder(token, propostaId, entrada: AcaoProposta) {
    const resposta = await requisitarContaBack<unknown>(`store/proposals/${encodeURIComponent(propostaId)}`, {
      token,
      metodo: "PATCH",
      corpo: entrada.acao === "contrapropor"
        ? { action: entrada.acao, amount_centavos: entrada.valorCentavos, expires_in_hours: entrada.validadeHoras }
        : { action: entrada.acao },
    });
    return mapearProposta(resposta);
  },
  async checkout(token, propostaId) {
    const resposta = await requisitarContaBack<unknown>(`store/proposals/${encodeURIComponent(propostaId)}/checkout`, { token });
    return mapearCheckout(resposta);
  },
  async comprar(token, propostaId) {
    const resposta = await requisitarContaBack<unknown>(`store/proposals/${encodeURIComponent(propostaId)}/checkout`, {
      token,
      metodo: "POST",
      corpo: {},
    });
    return mapearCompra(resposta);
  },
};
