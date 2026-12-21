import "server-only";

import { modoApiHttp } from "./config";
import { ErroAnuncioConta } from "./conta-erro";
import { alterarAnuncioContaMock, listarAnunciosContaMock, obterAnuncioContaMock } from "./conta-mock";
import type { AcaoAnuncioConta } from "./conta";
import { lerUsuarioSessao } from "@/lib/api/conta/servidor";

async function vendedorObrigatorio(token: string): Promise<string> {
  const usuario = await lerUsuarioSessao(token);
  if (!usuario) throw new ErroAnuncioConta("Entre novamente para acessar seus anúncios.", "nao-autenticado", 401);
  if (!usuario.modoVendedor) throw new ErroAnuncioConta("Ative o modo vendedor para acessar seus anúncios.", "modo-vendedor-inativo", 403);
  if (modoApiHttp()) throw new ErroAnuncioConta("A gestão de anúncios aguarda o contrato de vendedor do Back #4.", "contrato-anuncios-pendente", 503);
  return usuario.id;
}

export async function listarAnunciosConta(token: string) {
  return listarAnunciosContaMock(await vendedorObrigatorio(token));
}

export async function obterAnuncioConta(token: string, id: string) {
  return obterAnuncioContaMock(await vendedorObrigatorio(token), id);
}

export async function alterarAnuncioConta(token: string, id: string, acao: AcaoAnuncioConta) {
  return alterarAnuncioContaMock(await vendedorObrigatorio(token), id, acao);
}
