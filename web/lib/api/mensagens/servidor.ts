import "server-only";
import { modoApiHttp } from "@/lib/anuncios/config";
import { provedorMensagensHttp } from "./http";
import { provedorMensagensMock } from "./mock";
import type { AcaoProposta, EntradaProposta, ProvedorMensagens } from "./contrato";

export function mensagensAtivas(): boolean {
  const configuracao = process.env.SEBO_MENSAGENS_ATIVAS?.trim().toLowerCase();
  if (configuracao === "true") return true;
  if (configuracao === "false") return false;
  return !modoApiHttp();
}

function provedor(): ProvedorMensagens {
  return modoApiHttp() ? provedorMensagensHttp : provedorMensagensMock;
}

export function listarMensagens(token: string, selecao: { conversaId?: string; anuncioId?: string }) {
  return provedor().listar(token, selecao);
}

export function enviarMensagem(token: string, conversaId: string, texto: string, chaveIdempotencia: string) {
  return provedor().enviar(token, conversaId, texto, chaveIdempotencia);
}

export function criarProposta(token: string, conversaId: string, entrada: EntradaProposta) {
  return provedor().propor(token, conversaId, entrada);
}

export function responderProposta(token: string, propostaId: string, entrada: AcaoProposta) {
  return provedor().responder(token, propostaId, entrada);
}

export function carregarCheckoutProposta(token: string, propostaId: string) {
  return provedor().checkout(token, propostaId);
}

export function comprarProposta(token: string, propostaId: string) {
  return provedor().comprar(token, propostaId);
}
