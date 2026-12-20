import "server-only";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ErroEquipe } from "./mock";
import { exigirPermissaoEquipe } from "./servidor";
import type { PermissaoEquipe } from "./contrato";

export async function exigirPermissaoEquipePagina(permissao: PermissaoEquipe) {
  await connection();
  try {
    return await exigirPermissaoEquipe(permissao);
  } catch (erro) {
    if (erro instanceof ErroEquipe && erro.status === 401) redirect("/admin/entrar");
    if (erro instanceof ErroEquipe && erro.status === 403) redirect("/admin/sem-permissao");
    throw erro;
  }
}
