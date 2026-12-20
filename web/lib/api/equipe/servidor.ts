import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { ErroEquipe } from "./mock";
import { PAPEIS_EQUIPE, permissoesDoPapel, temPermissaoEquipe, type PapelEquipe, type PermissaoEquipe } from "@/lib/equipe/permissoes";
import type { SessaoEquipe } from "./contrato";

export const COOKIE_SESSAO_EQUIPE = "sebo_equipe_sessao";
const DURACAO_SESSAO_SEGUNDOS = 60 * 60 * 8;

const payloadSessaoSchema = z.object({
  id: z.string().min(1),
  nome: z.string().min(1),
  papel: z.enum(PAPEIS_EQUIPE),
  expiraEm: z.number().int().positive(),
});

function segredoConfigurado(): string | null {
  const segredo = process.env.SEBO_EQUIPE_SESSAO_SEGREDO?.trim();
  return segredo && Buffer.byteLength(segredo) >= 32 ? segredo : null;
}

function assinar(conteudo: string, segredo: string): string {
  return createHmac("sha256", segredo).update(conteudo).digest("base64url");
}

function compararSegredo(valor: string, esperado: string): boolean {
  const a = Buffer.from(valor);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function validarCredencialEquipe(emailEntrada: string, senha: string): SessaoEquipe {
  if (!segredoConfigurado()) {
    throw new ErroEquipe("O acesso da equipe ainda não está configurado neste ambiente.", "acesso-equipe-nao-configurado", 503);
  }

  const credenciais = PAPEIS_EQUIPE.flatMap((papel) => {
    const prefixo = `SEBO_EQUIPE_${papel.toLocaleUpperCase("pt-BR")}`;
    const email = papel === "admin"
      ? process.env[`${prefixo}_EMAIL`]?.trim() || process.env.SEBO_EQUIPE_LOGIN_EMAIL?.trim()
      : process.env[`${prefixo}_EMAIL`]?.trim();
    const senhaConfigurada = papel === "admin"
      ? process.env[`${prefixo}_SENHA`] || process.env.SEBO_EQUIPE_LOGIN_SENHA
      : process.env[`${prefixo}_SENHA`];
    if (!email || !senhaConfigurada) return [];
    return [{ papel, email: email.toLocaleLowerCase("pt-BR"), senha: senhaConfigurada }];
  });

  if (!credenciais.length) {
    throw new ErroEquipe("O acesso da equipe ainda não está configurado neste ambiente.", "acesso-equipe-nao-configurado", 503);
  }

  const emailEntradaNormalizado = emailEntrada.trim().toLocaleLowerCase("pt-BR");
  const credencial = credenciais.find((item) => {
    const emailOk = compararSegredo(emailEntradaNormalizado, item.email);
    const senhaOk = compararSegredo(senha, item.senha);
    return emailOk && senhaOk;
  });
  if (!credencial) throw new ErroEquipe("E-mail ou senha incorretos.", "credencial-equipe-invalida", 401);

  const expiraEm = Math.floor(Date.now() / 1000) + DURACAO_SESSAO_SEGUNDOS;
  const prefixo = `SEBO_EQUIPE_${credencial.papel.toLocaleUpperCase("pt-BR")}`;
  return {
    id: `equipe-${credencial.papel}`,
    nome: process.env[`${prefixo}_NOME`]?.trim() || (credencial.papel === "admin" ? process.env.SEBO_EQUIPE_LOGIN_NOME?.trim() : undefined) || `Equipe ${credencial.papel}`,
    papel: credencial.papel as PapelEquipe,
    permissoes: permissoesDoPapel(credencial.papel),
    expiraEm,
  };
}

export function serializarSessaoEquipe(sessao: SessaoEquipe): string {
  const segredo = segredoConfigurado();
  if (!segredo) throw new ErroEquipe("O acesso da equipe ainda não está configurado neste ambiente.", "acesso-equipe-nao-configurado", 503);
  const payload = Buffer.from(JSON.stringify({ id: sessao.id, nome: sessao.nome, papel: sessao.papel, expiraEm: sessao.expiraEm })).toString("base64url");
  return `${payload}.${assinar(payload, segredo)}`;
}

export function verificarTokenEquipe(token: string | undefined): SessaoEquipe | null {
  if (!token) return null;
  const segredo = segredoConfigurado();
  if (!segredo) return null;
  const [payload, assinatura, ...sobra] = token.split(".");
  if (!payload || !assinatura || sobra.length) return null;
  if (!compararSegredo(assinatura, assinar(payload, segredo))) return null;
  try {
    const valor: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const sessao = payloadSessaoSchema.safeParse(valor);
    if (!sessao.success || sessao.data.expiraEm <= Math.floor(Date.now() / 1000)) return null;
    return { ...sessao.data, permissoes: permissoesDoPapel(sessao.data.papel) };
  } catch {
    return null;
  }
}

export async function sessaoEquipeAtual(): Promise<SessaoEquipe | null> {
  const token = (await cookies()).get(COOKIE_SESSAO_EQUIPE)?.value;
  return verificarTokenEquipe(token);
}

export async function exigirPermissaoEquipe(permissao: PermissaoEquipe): Promise<SessaoEquipe> {
  const sessao = await sessaoEquipeAtual();
  if (!sessao) throw new ErroEquipe("Entre com uma sessão da equipe para continuar.", "equipe-nao-autenticada", 401);
  if (!temPermissaoEquipe(sessao.papel, permissao)) throw new ErroEquipe("Sua sessão não tem permissão para esta ação.", "equipe-sem-permissao", 403);
  return sessao;
}

export async function gravarCookieEquipe(sessao: SessaoEquipe): Promise<void> {
  (await cookies()).set(COOKIE_SESSAO_EQUIPE, serializarSessaoEquipe(sessao), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: DURACAO_SESSAO_SEGUNDOS,
  });
}

export async function apagarCookieEquipe(): Promise<void> {
  (await cookies()).delete(COOKIE_SESSAO_EQUIPE);
}
