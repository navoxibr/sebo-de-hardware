import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import {
  cadastroContaSchema,
  dadosLegadosContaSchema,
  enderecoContaSchema,
  enderecoEntradaSchema,
  emailContaSchema,
  perfilEntradaSchema,
  uploadVerificacaoEntradaSchema,
  type DadosLegadosConta,
  type EnderecoConta,
  type ResumoConta,
  type UsuarioConta,
} from "./contrato";
import {
  alternarSalvoMock,
  cancelarAlertaMock,
  criarAlertaVisitanteMock,
  encerrarSessaoMock,
  excluirContaMock,
  exportarContaMock,
  ErroContaMock,
  migrarDadosLegadosMock,
  obterResumoContaMock,
  obterSessaoMock,
  reenviarCodigoMock,
  removerEnderecoMock,
  salvarEnderecoMock,
  solicitarCodigoMock,
  verificarCodigoMock,
  atualizarPerfilMock,
  obterVerificacaoMock,
  criarUploadVerificacaoMock,
  concluirUploadVerificacaoMock,
  enviarVerificacaoMock,
} from "./mock";
import { ErroContaHttp, requisitarContaBack } from "./http";
import {
  atualizarPerfilSebo,
  cadastrarSebo,
  criarAlertaSebo,
  definirSalvoSebo,
  entrarSebo,
  excluirAlertaSebo,
  excluirEnderecoSebo,
  importarDadosLegadosSebo,
  pedirCodigoSebo,
  resumoSebo,
  salvarEnderecoSebo,
  usuarioSebo,
  verificacaoSebo,
} from "./sebo";

export const COOKIE_SESSAO = "sebo_sessao";
const COOKIE_CADASTRO = "sebo_cadastro";
const TEMPO_CADASTRO_SEGUNDOS = 60 * 15;
const TEMPO_SESSAO_SEGUNDOS = 60 * 60 * 24 * 30;

function modo(): "mock" | "http" {
  const valor = process.env.SEBO_API_MODO?.trim().toLowerCase() || "mock";
  if (valor !== "mock" && valor !== "http") throw new Error("SEBO_API_MODO deve ser 'mock' ou 'http'.");
  return valor;
}

export async function lerTokenSessao(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_SESSAO)?.value;
}

export async function tokenSessaoObrigatorio(): Promise<string> {
  const token = await lerTokenSessao();
  if (!token) throw new ErroContaHttp("Entre novamente para continuar.", "nao-autenticado", 401);
  return token;
}

export async function gravarCookieSessao(token: string): Promise<void> {
  (await cookies()).set(COOKIE_SESSAO, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: TEMPO_SESSAO_SEGUNDOS,
  });
}

export async function gravarCookieCadastro(token: string): Promise<void> {
  (await cookies()).set(COOKIE_CADASTRO, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/api/sessao",
    maxAge: TEMPO_CADASTRO_SEGUNDOS,
  });
}

export async function apagarCookieCadastro(): Promise<void> {
  (await cookies()).delete({ name: COOKIE_CADASTRO, path: "/api/sessao" });
}

export async function apagarCookieSessao(): Promise<void> {
  (await cookies()).delete(COOKIE_SESSAO);
}

function temDadosLegados(dados: DadosLegadosConta): boolean {
  return Boolean(dados.usuario || dados.enderecos.length || dados.salvos.length || Object.keys(dados.alertas).length);
}

export async function pedirCodigoConta(emailEntrada: string) {
  const email = emailContaSchema.parse(emailEntrada);
  return modo() === "mock" ? solicitarCodigoMock(email) : pedirCodigoSebo(email);
}

export async function reenviarCodigoConta(emailEntrada: string, challengeId: string) {
  const email = emailContaSchema.parse(emailEntrada);
  return modo() === "mock" ? reenviarCodigoMock(email, challengeId) : pedirCodigoSebo(email);
}

export async function verificarCodigoConta(emailEntrada: string, challengeId: string, codigo: string, dadosLegadosEntrada?: unknown) {
  const email = emailContaSchema.parse(emailEntrada);
  const dadosLegados = dadosLegadosContaSchema.parse(dadosLegadosEntrada ?? {});
  if (dadosLegados.usuario && dadosLegados.usuario.email !== email) {
    throw new ErroContaMock("Os dados salvos neste navegador pertencem a outro e-mail. Entre com esse e-mail para transferi-los.", "email-legado-diferente", 409);
  }

  if (modo() === "mock") {
    const resultado = verificarCodigoMock(email, challengeId, codigo);
    try {
      if (temDadosLegados(dadosLegados)) migrarDadosLegadosMock(resultado.token, dadosLegados);
      return { ...resultado, conta: obterResumoContaMock(resultado.token) };
    } catch (erro) {
      encerrarSessaoMock(resultado.token);
      throw erro;
    }
  }

  const { token, cadastroPendente } = await entrarSebo(email, codigo);
  if (cadastroPendente) return { tokenCadastro: token };
  return abrirSessaoSebo(token, dadosLegados);
}

async function abrirSessaoSebo(token: string, dadosLegados: DadosLegadosConta) {
  if (temDadosLegados(dadosLegados)) await importarDadosLegadosSebo(token, dadosLegados);
  const conta = await resumoSebo(token);
  return { token, usuario: conta.usuario, conta };
}

export async function concluirCadastroConta(entrada: unknown, dadosLegadosEntrada?: unknown) {
  const dados = cadastroContaSchema.parse(entrada);
  const dadosLegados = dadosLegadosContaSchema.parse(dadosLegadosEntrada ?? {});
  const tokenCadastro = (await cookies()).get(COOKIE_CADASTRO)?.value;
  if (!tokenCadastro || modo() === "mock") {
    throw new ErroContaHttp("O tempo para concluir o cadastro acabou. Peça outro código.", "cadastro-vencido", 401);
  }
  return abrirSessaoSebo(await cadastrarSebo(tokenCadastro, dados), dadosLegados);
}

export async function lerUsuarioSessao(token: string | undefined): Promise<UsuarioConta | null> {
  if (!token) return null;
  if (modo() === "mock") return obterSessaoMock(token);
  try {
    return await usuarioSebo(token);
  } catch (erro) {
    if (erro instanceof ErroContaHttp && erro.status === 401) return null;
    throw erro;
  }
}

export async function obterResumoConta(token: string): Promise<ResumoConta> {
  if (modo() === "mock") return obterResumoContaMock(token);
  return resumoSebo(token);
}

export async function atualizarPerfilConta(token: string, dadosEntrada: unknown): Promise<UsuarioConta> {
  const dados = perfilEntradaSchema.parse(dadosEntrada);
  if (modo() === "mock") return atualizarPerfilMock(token, dados);
  return atualizarPerfilSebo(token, dados);
}

export async function obterVerificacaoConta(token: string) {
  if (modo() === "mock") return obterVerificacaoMock(token);
  return verificacaoSebo(token);
}

function semEnvioDeDocumentos(): never {
  throw new ErroContaHttp(
    "A equipe analisa o CPF do seu cadastro. Confira se ele está preenchido em Dados e aguarde a resposta.",
    "envio-documentos-indisponivel",
    409,
  );
}

export async function solicitarUploadVerificacao(token: string, entradaDesconhecida: unknown) {
  const entrada = uploadVerificacaoEntradaSchema.parse(entradaDesconhecida);
  if (modo() === "mock") return criarUploadVerificacaoMock(token, entrada);
  return semEnvioDeDocumentos();
}

export function concluirUploadVerificacaoMockSeguro(token: string, arquivoId: string, contentType: string, bytes: Uint8Array) {
  if (modo() !== "mock") throw new ErroContaHttp("O envio de arquivos é feito direto para a URL assinada da API.", "rota-mock-desativada", 404);
  return concluirUploadVerificacaoMock(token, arquivoId, contentType, bytes);
}

export async function enviarVerificacaoConta(token: string) {
  if (modo() === "mock") return enviarVerificacaoMock(token);
  return semEnvioDeDocumentos();
}

export async function salvarEnderecoConta(token: string, entrada: unknown): Promise<EnderecoConta> {
  const endereco = enderecoEntradaSchema.parse(entrada);
  if (modo() === "mock") return salvarEnderecoMock(token, { ...endereco, id: randomUUID() });
  return salvarEnderecoSebo(token, endereco);
}

export async function editarEnderecoConta(token: string, id: string, entrada: unknown): Promise<EnderecoConta> {
  const endereco = enderecoEntradaSchema.parse(entrada);
  if (modo() === "mock") return salvarEnderecoMock(token, { ...endereco, id });
  return salvarEnderecoSebo(token, endereco, id);
}

export async function excluirEnderecoConta(token: string, id: string): Promise<void> {
  if (modo() === "mock") return removerEnderecoMock(token, id);
  await excluirEnderecoSebo(token, id);
}

export async function definirSalvoConta(token: string, slug: string, salvo: boolean): Promise<string[]> {
  if (modo() === "mock") return alternarSalvoMock(token, slug, salvo);
  return definirSalvoSebo(token, slug, salvo);
}

export async function criarAlertaVisitante(emailEntrada: string, slug: string): Promise<void> {
  const email = emailContaSchema.parse(emailEntrada);
  if (modo() === "mock") return criarAlertaVisitanteMock(email, slug);
  await criarAlertaSebo(email, slug);
}

export async function excluirAlertaConta(token: string, slug: string): Promise<Record<string, string>> {
  if (modo() === "mock") return cancelarAlertaMock(token, slug);
  return excluirAlertaSebo(token, slug);
}

export async function exportarDadosConta(token: string): Promise<unknown> {
  if (modo() === "mock") return exportarContaMock(token);
  return requisitarContaBack("store/sebo/conta/dados", { token });
}

export async function excluirConta(token: string): Promise<void> {
  if (modo() === "mock") return excluirContaMock(token);
  await requisitarContaBack("store/sebo/conta/excluir", { metodo: "POST", token, corpo: { confirmar: true } });
}

export async function encerrarSessao(token: string | undefined): Promise<void> {
  if (!token || modo() !== "mock") return;
  encerrarSessaoMock(token);
}

export function validarDadosEndereco(valor: unknown) {
  return enderecoEntradaSchema.parse(valor);
}

export function validarDadosLegados(valor: unknown) {
  return dadosLegadosContaSchema.parse(valor);
}

export function converterEndereco(valor: unknown) {
  return enderecoContaSchema.parse(valor);
}

export function obterCodigoModoMock(): boolean {
  return modo() === "mock";
}
