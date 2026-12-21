import { requisitarContaCliente } from "@/lib/api/conta/cliente";
import type {
  AcaoProposta,
  CaixaMensagens,
  CheckoutProposta,
  EntradaProposta,
  ResultadoCompraProposta,
  ResultadoCriacaoProposta,
  ResultadoEnvioMensagem,
  Proposta,
} from "./contrato";

export function carregarMensagens(selecao: { conversaId?: string; anuncioId?: string }) {
  const query = new URLSearchParams();
  if (selecao.conversaId) query.set("conversa", selecao.conversaId);
  if (selecao.anuncioId) query.set("anuncio", selecao.anuncioId);
  const sufixo = query.toString();
  return requisitarContaCliente<CaixaMensagens>(`/api/conta/mensagens${sufixo ? `?${sufixo}` : ""}`);
}

export function enviarMensagem(conversaId: string, texto: string, chaveIdempotencia: string) {
  return requisitarContaCliente<ResultadoEnvioMensagem>(`/api/conta/mensagens/${encodeURIComponent(conversaId)}/mensagens`, {
    metodo: "POST",
    corpo: { texto, chaveIdempotencia },
  });
}

export function criarProposta(conversaId: string, entrada: EntradaProposta) {
  return requisitarContaCliente<ResultadoCriacaoProposta>(`/api/conta/mensagens/${encodeURIComponent(conversaId)}/propostas`, {
    metodo: "POST",
    corpo: entrada,
  });
}

export function responderProposta(propostaId: string, entrada: AcaoProposta) {
  return requisitarContaCliente<Proposta>(`/api/conta/propostas/${encodeURIComponent(propostaId)}`, {
    metodo: "PATCH",
    corpo: entrada,
  });
}

export function carregarCheckoutProposta(propostaId: string) {
  return requisitarContaCliente<CheckoutProposta>(`/api/conta/propostas/${encodeURIComponent(propostaId)}/checkout`);
}

export function comprarProposta(propostaId: string) {
  return requisitarContaCliente<ResultadoCompraProposta>(`/api/conta/propostas/${encodeURIComponent(propostaId)}/checkout`, {
    metodo: "POST",
    corpo: {},
  });
}
