import "server-only";

import { ErroVendas } from "./erro";
import { adicionarFotosVendaMock, listarVendasMock, marcarVendaPostadaMock, obterVendaMock } from "./mock";
import type { ResumoVenda, VendaDetalhe } from "./contrato";
import { lerUsuarioSessao } from "@/lib/api/conta/servidor";

function modoApi() {
  return process.env.SEBO_API_MODO?.trim().toLowerCase() || "mock";
}

async function vendedorObrigatorio(token: string) {
  const usuario = await lerUsuarioSessao(token);
  if (!usuario) throw new ErroVendas("Entre novamente para ver suas vendas.", "nao-autenticado", 401);
  if (!usuario.modoVendedor) throw new ErroVendas("Ative o modo vendedor para acessar suas vendas.", "modo-vendedor-inativo", 403);
  if (modoApi() !== "mock") throw new ErroVendas("A API de vendas do vendedor ainda aguarda o contrato do Back. Esta ação não foi enviada a uma API real.", "contrato-vendas-pendente", 501);
  return usuario.id;
}

export async function listarVendasConta(token: string): Promise<ResumoVenda[]> {
  return listarVendasMock(await vendedorObrigatorio(token));
}

export async function obterVendaConta(token: string, id: string): Promise<VendaDetalhe> {
  return obterVendaMock(await vendedorObrigatorio(token), id);
}

export async function adicionarFotosVendaConta(token: string, id: string, arquivos: File[]): Promise<VendaDetalhe> {
  return adicionarFotosVendaMock(await vendedorObrigatorio(token), id, arquivos);
}

export async function marcarVendaPostadaConta(token: string, id: string, rastreio?: string): Promise<VendaDetalhe> {
  return marcarVendaPostadaMock(await vendedorObrigatorio(token), id, rastreio);
}
