import "server-only";

import { cpfValido } from "@/lib/validacao";
import { lerUsuarioSessao, obterVerificacaoConta } from "@/lib/api/conta/servidor";
import { modoApiHttp } from "@/lib/anuncios/config";
import { ErroCarteira } from "./erro";
import {
  cadastrarChavePixMock,
  obterCarteiraMock,
  obterLancamentosCarteiraMock,
  solicitarSaqueMock,
} from "./mock";

function aguardaBack(): never {
  throw new ErroCarteira("A carteira aguarda contratos de chave Pix, saldos, saques e extrato do Back #9/#46.", "contrato-carteira-pendente", 503);
}

async function obterContexto(token: string) {
  const usuario = await lerUsuarioSessao(token);
  if (!usuario) throw new ErroCarteira("Entre novamente para acessar sua carteira.", "nao-autenticado", 401);
  if (!usuario.modoVendedor) throw new ErroCarteira("Ative o modo vendedor para acessar sua carteira.", "modo-vendedor-inativo", 403);
  if (modoApiHttp()) aguardaBack();
  const verificacao = await obterVerificacaoConta(token);
  return { usuario, verificacao };
}

function exigirVerificacao(verificacao: { status: string; cpfVerificado: boolean }) {
  if (verificacao.status !== "aprovado" || !verificacao.cpfVerificado) {
    throw new ErroCarteira("A verificação do CPF precisa estar aprovada para cadastrar a chave Pix ou solicitar saques.", "verificacao-pendente", 403);
  }
}

export async function obterCarteiraConta(token: string, pagina: number) {
  const { verificacao } = await obterContexto(token);
  return obterCarteiraMock(token, pagina, {
    status: verificacao.status,
    motivo: verificacao.motivo,
    cpfVerificado: verificacao.cpfVerificado,
  });
}

export async function cadastrarChavePixConta(token: string) {
  const { usuario, verificacao } = await obterContexto(token);
  exigirVerificacao(verificacao);
  if (!usuario.cpf || !cpfValido(usuario.cpf)) {
    throw new ErroCarteira("Adicione e confirme o CPF em Dados e login antes de cadastrar a chave Pix.", "cpf-ausente", 409);
  }
  return cadastrarChavePixMock(token, usuario.cpf);
}

export async function confirmarChavePixConta(token: string, desafioId: string, codigo: string) {
  const { verificacao } = await obterContexto(token);
  exigirVerificacao(verificacao);
  if (modoApiHttp()) aguardaBack();
  // O mock local não exige confirmação por código. O fluxo fica no contrato para a resposta futura da API.
  void desafioId;
  void codigo;
  throw new ErroCarteira("Não há confirmação de chave Pix pendente nesta demonstração.", "confirmacao-pix-ausente", 404);
}

export async function solicitarSaqueConta(token: string, valor: number, chaveIdempotencia: string) {
  const { usuario, verificacao } = await obterContexto(token);
  exigirVerificacao(verificacao);
  if (!usuario.cpf || !cpfValido(usuario.cpf)) {
    throw new ErroCarteira("O CPF da conta não está disponível para confirmar a chave Pix.", "cpf-ausente", 409);
  }
  return solicitarSaqueMock(token, valor, chaveIdempotencia);
}

export async function exportarCarteiraConta(token: string) {
  await obterContexto(token);
  return obterLancamentosCarteiraMock(token);
}
