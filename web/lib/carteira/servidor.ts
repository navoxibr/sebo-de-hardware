import "server-only";

import { lerUsuarioSessao } from "@/lib/api/conta/servidor";
import { modoApiHttp } from "@/lib/anuncios/config";
import { ErroCarteira } from "./erro";
import { obterCarteiraMock } from "./mock";

export async function obterCarteiraConta(token: string, pagina: number) {
  const usuario = await lerUsuarioSessao(token);
  if (!usuario) throw new ErroCarteira("Entre novamente para acessar sua carteira.", "nao-autenticado", 401);
  if (!usuario.modoVendedor) throw new ErroCarteira("Ative o modo vendedor para acessar sua carteira.", "modo-vendedor-inativo", 403);
  if (modoApiHttp()) throw new ErroCarteira("A carteira aguarda o contrato de saldos e extrato do Back #46.", "contrato-carteira-pendente", 503);
  return obterCarteiraMock(pagina);
}
