import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FilaAnuncios } from "@/components/equipe/filas";
import { filtroEquipeSchema } from "@/lib/api/equipe/contrato";
import { listarAnunciosEquipe } from "@/lib/api/equipe/mock";
import { rotaInicialEquipe, temPermissaoEquipe } from "@/lib/equipe/permissoes";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";

export const metadata: Metadata = { title: "Painel da equipe" };

export default async function AdminPage(props: PageProps<"/admin">) {
  const sessao = await exigirPermissaoEquipePagina("equipe:sair");
  if (!temPermissaoEquipe(sessao.papel, "anuncios:ler")) redirect(rotaInicialEquipe(sessao.papel));
  const params = await props.searchParams;
  const filtro = filtroEquipeSchema.parse({ q: params.q ?? "", estado: params.estado ?? "em_revisao", pagina: params.pagina ?? "1" });
  return <FilaAnuncios fila={listarAnunciosEquipe(filtro)} filtro={filtro} />;
}
