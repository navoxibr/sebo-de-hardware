import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  dadosLegadosContaSchema,
  enderecoContaSchema,
  enderecoEntradaSchema,
  emailContaSchema,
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
} from "./mock";
import { ErroContaHttp, requisitarContaBack } from "./http";

export const COOKIE_SESSAO = "sebo_sessao";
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

export async function apagarCookieSessao(): Promise<void> {
  (await cookies()).delete(COOKIE_SESSAO);
}

function erroFormato(mensagem: string): never {
  throw new ErroContaHttp(mensagem, "resposta-invalida", 502);
}

function mapearUsuarioApi(valor: unknown): UsuarioConta {
  const schema = z.object({
    id: z.string().min(1),
    email: emailContaSchema,
    first_name: z.string().optional().default(""),
    last_name: z.string().optional().default(""),
    name: z.string().optional(),
  }).passthrough();
  const parsed = schema.safeParse(valor);
  if (!parsed.success) return erroFormato("A API devolveu um perfil de conta inválido.");
  const nome = parsed.data.name?.trim() || [parsed.data.first_name, parsed.data.last_name].filter(Boolean).join(" ");
  return { id: parsed.data.id, email: parsed.data.email, nome };
}

function mapearEnderecoApi(valor: unknown): EnderecoConta {
  const schema = z.object({
    id: z.string().min(1),
    label: z.string().optional().default("Endereço"),
    postal_code: z.string().min(1),
    address_1: z.string().min(1),
    address_2: z.string().optional().default(""),
    address_3: z.string().optional().default(""),
    neighborhood: z.string().min(1),
    city: z.string().min(1),
    province: z.string().length(2),
  }).passthrough();
  const parsed = schema.safeParse(valor);
  if (!parsed.success) return erroFormato("A API devolveu um endereço inválido.");
  return enderecoContaSchema.parse({
    id: parsed.data.id,
    apelido: parsed.data.label,
    cep: parsed.data.postal_code,
    rua: parsed.data.address_1,
    numero: parsed.data.address_2,
    complemento: parsed.data.address_3,
    bairro: parsed.data.neighborhood,
    cidade: parsed.data.city,
    uf: parsed.data.province,
  });
}

function enderecoParaApi(endereco: Omit<EnderecoConta, "id"> | EnderecoConta) {
  return {
    ...( "id" in endereco ? { id: endereco.id } : {} ),
    label: endereco.apelido,
    postal_code: endereco.cep.replace(/\D/g, ""),
    address_1: endereco.rua,
    address_2: endereco.numero,
    address_3: endereco.complemento ?? "",
    neighborhood: endereco.bairro,
    city: endereco.cidade,
    province: endereco.uf,
    country_code: "br",
  };
}

function listaApi<T>(valor: unknown, chave: string, mapear: (item: unknown) => T): T[] {
  const parsed = z.object({ [chave]: z.array(z.unknown()) }).passthrough().safeParse(valor);
  if (!parsed.success) return erroFormato("A API devolveu uma lista de conta inválida.");
  return (parsed.data[chave] as unknown[]).map(mapear);
}

async function usuarioApi(token: string): Promise<UsuarioConta> {
  const json = await requisitarContaBack<{ customer?: unknown }>("store/customers/me", { token });
  if (!json || typeof json !== "object" || !("customer" in json)) return erroFormato("A API não devolveu o perfil da conta.");
  return mapearUsuarioApi(json.customer);
}

function dadosLegadosApi(dados: DadosLegadosConta) {
  return {
    profile: dados.usuario ? { email: dados.usuario.email, name: dados.usuario.nome } : null,
    addresses: dados.enderecos.map(enderecoParaApi),
    saved_products: dados.salvos.map((product_handle) => ({ product_handle })),
    alerts: Object.entries(dados.alertas).map(([product_handle, email]) => ({ product_handle, email })),
  };
}

function temDadosLegados(dados: DadosLegadosConta): boolean {
  return Boolean(dados.usuario || dados.enderecos.length || dados.salvos.length || Object.keys(dados.alertas).length);
}

export async function pedirCodigoConta(emailEntrada: string) {
  const email = emailContaSchema.parse(emailEntrada);
  if (modo() === "mock") return solicitarCodigoMock(email);
  const resposta = await requisitarContaBack<unknown>("auth/customer/email-code", {
    metodo: "POST",
    corpo: { email },
  });
  const parsed = z.object({ challenge_id: z.string().min(1), expires_in_seconds: z.number().int().positive(), resend_after_seconds: z.number().int().nonnegative() }).safeParse(resposta);
  if (!parsed.success) return erroFormato("A API devolveu um pedido de código inválido.");
  return { challengeId: parsed.data.challenge_id, expiresInSeconds: parsed.data.expires_in_seconds, resendAfterSeconds: parsed.data.resend_after_seconds };
}

export async function reenviarCodigoConta(emailEntrada: string, challengeId: string) {
  const email = emailContaSchema.parse(emailEntrada);
  if (modo() === "mock") return reenviarCodigoMock(email, challengeId);
  const resposta = await requisitarContaBack<unknown>("auth/customer/email-code/resend", {
    metodo: "POST",
    corpo: { email, challenge_id: challengeId },
  });
  const parsed = z.object({ challenge_id: z.string().min(1), expires_in_seconds: z.number().int().positive(), resend_after_seconds: z.number().int().nonnegative() }).safeParse(resposta);
  if (!parsed.success) return erroFormato("A API devolveu um reenvio de código inválido.");
  return { challengeId: parsed.data.challenge_id, expiresInSeconds: parsed.data.expires_in_seconds, resendAfterSeconds: parsed.data.resend_after_seconds };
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

  const resposta = await requisitarContaBack<unknown>("auth/customer/email-code/verify", {
    metodo: "POST",
    corpo: { email, challenge_id: challengeId, code: codigo },
  });
  const parsed = z.object({ token: z.string().min(1), customer: z.unknown() }).safeParse(resposta);
  if (!parsed.success) return erroFormato("A API não devolveu uma sessão válida.");
  const usuario = mapearUsuarioApi(parsed.data.customer);
  if (temDadosLegados(dadosLegados)) {
    await requisitarContaBack("store/customers/me/import-local-data", {
      metodo: "POST",
      token: parsed.data.token,
      corpo: dadosLegadosApi(dadosLegados),
    });
  }
  const conta = await obterResumoContaHttp(parsed.data.token, usuario);
  return { token: parsed.data.token, usuario, conta };
}

export async function lerUsuarioSessao(token: string | undefined): Promise<UsuarioConta | null> {
  if (!token) return null;
  if (modo() === "mock") return obterSessaoMock(token);
  try {
    return await usuarioApi(token);
  } catch (erro) {
    if (erro instanceof ErroContaHttp && erro.status === 401) return null;
    throw erro;
  }
}

async function obterResumoContaHttp(token: string, usuarioConhecido?: UsuarioConta): Promise<ResumoConta> {
  const [usuario, enderecosJson, salvosJson, alertasJson] = await Promise.all([
    usuarioConhecido ? Promise.resolve(usuarioConhecido) : usuarioApi(token),
    requisitarContaBack<unknown>("store/customers/me/addresses", { token }),
    requisitarContaBack<unknown>("store/customers/me/saved-products", { token }),
    requisitarContaBack<unknown>("store/customers/me/alerts", { token }),
  ]);
  const enderecos = listaApi(enderecosJson, "addresses", mapearEnderecoApi);
  const salvos = listaApi(salvosJson, "items", (item) => {
    const parsed = z.object({ product_handle: z.string().min(1) }).passthrough().safeParse(item);
    if (!parsed.success) return erroFormato("A API devolveu um item salvo inválido.");
    return parsed.data.product_handle;
  });
  const alertas = listaApi(alertasJson, "alerts", (item) => {
    const parsed = z.object({ product_handle: z.string().min(1), email: emailContaSchema }).passthrough().safeParse(item);
    if (!parsed.success) return erroFormato("A API devolveu um alerta inválido.");
    return [parsed.data.product_handle, parsed.data.email] as const;
  });
  return { usuario, enderecos, salvos, alertas: Object.fromEntries(alertas) };
}

export async function obterResumoConta(token: string): Promise<ResumoConta> {
  if (modo() === "mock") return obterResumoContaMock(token);
  return obterResumoContaHttp(token);
}

export async function atualizarNomeConta(token: string, nome: string): Promise<UsuarioConta> {
  if (modo() === "mock") return atualizarPerfilMock(token, nome);
  const partes = nome.trim().split(/\s+/);
  const first_name = partes.shift() ?? "";
  const last_name = partes.join(" ");
  const resposta = await requisitarContaBack<unknown>("store/customers/me", {
    metodo: "POST",
    token,
    corpo: { first_name, last_name },
  });
  const customer = resposta && typeof resposta === "object" && "customer" in resposta ? resposta.customer : resposta;
  return mapearUsuarioApi(customer);
}

export async function salvarEnderecoConta(token: string, entrada: unknown): Promise<EnderecoConta> {
  const endereco = enderecoEntradaSchema.parse(entrada);
  if (modo() === "mock") return salvarEnderecoMock(token, { ...endereco, id: randomUUID() });
  const resposta = await requisitarContaBack<unknown>("store/customers/me/addresses", { metodo: "POST", token, corpo: enderecoParaApi(endereco) });
  const parsed = z.object({ address: z.unknown() }).passthrough().safeParse(resposta);
  if (!parsed.success) return erroFormato("A API não devolveu o endereço salvo.");
  return mapearEnderecoApi(parsed.data.address);
}

export async function editarEnderecoConta(token: string, id: string, entrada: unknown): Promise<EnderecoConta> {
  const endereco = enderecoEntradaSchema.parse(entrada);
  if (modo() === "mock") return salvarEnderecoMock(token, { ...endereco, id });
  const resposta = await requisitarContaBack<unknown>(`store/customers/me/addresses/${encodeURIComponent(id)}`, {
    metodo: "POST",
    token,
    corpo: enderecoParaApi({ ...endereco, id }),
  });
  const parsed = z.object({ address: z.unknown() }).passthrough().safeParse(resposta);
  if (!parsed.success) return erroFormato("A API não devolveu o endereço atualizado.");
  return mapearEnderecoApi(parsed.data.address);
}

export async function excluirEnderecoConta(token: string, id: string): Promise<void> {
  if (modo() === "mock") return removerEnderecoMock(token, id);
  await requisitarContaBack(`store/customers/me/addresses/${encodeURIComponent(id)}`, { metodo: "DELETE", token });
}

export async function definirSalvoConta(token: string, slug: string, salvo: boolean): Promise<string[]> {
  if (modo() === "mock") return alternarSalvoMock(token, slug, salvo);
  const caminho = `store/customers/me/saved-products/${encodeURIComponent(slug)}`;
  await requisitarContaBack(caminho, { metodo: salvo ? "PUT" : "DELETE", token });
  const resposta = await requisitarContaBack<unknown>("store/customers/me/saved-products", { token });
  return listaApi(resposta, "items", (item) => {
    const parsed = z.object({ product_handle: z.string().min(1) }).passthrough().safeParse(item);
    if (!parsed.success) return erroFormato("A API devolveu um item salvo inválido.");
    return parsed.data.product_handle;
  });
}

export async function criarAlertaVisitante(emailEntrada: string, slug: string): Promise<void> {
  const email = emailContaSchema.parse(emailEntrada);
  if (modo() === "mock") return criarAlertaVisitanteMock(email, slug);
  await requisitarContaBack("store/alerts", { metodo: "POST", corpo: { email, product_handle: slug } });
}

export async function excluirAlertaConta(token: string, slug: string): Promise<Record<string, string>> {
  if (modo() === "mock") return cancelarAlertaMock(token, slug);
  await requisitarContaBack(`store/customers/me/alerts/${encodeURIComponent(slug)}`, { metodo: "DELETE", token });
  const resposta = await requisitarContaBack<unknown>("store/customers/me/alerts", { token });
  const alertas = listaApi(resposta, "alerts", (item) => {
    const parsed = z.object({ product_handle: z.string().min(1), email: emailContaSchema }).passthrough().safeParse(item);
    if (!parsed.success) return erroFormato("A API devolveu um alerta inválido.");
    return [parsed.data.product_handle, parsed.data.email] as const;
  });
  return Object.fromEntries(alertas);
}

export async function exportarDadosConta(token: string): Promise<unknown> {
  if (modo() === "mock") return exportarContaMock(token);
  return requisitarContaBack("store/customers/me/export", { token });
}

export async function excluirConta(token: string): Promise<void> {
  if (modo() === "mock") return excluirContaMock(token);
  await requisitarContaBack("store/customers/me", { metodo: "DELETE", token });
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
