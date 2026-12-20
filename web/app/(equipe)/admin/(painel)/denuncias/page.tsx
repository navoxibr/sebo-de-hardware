import type { Metadata } from "next";
import { FilaDenuncias } from "@/components/equipe/filas";
import { filtroEquipeSchema } from "@/lib/api/equipe/contrato";
import { listarDenunciasEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";

export const metadata: Metadata = { title: "Denúncias" };

export default async function DenunciasPage(props: PageProps<"/admin/denuncias">) {
  await exigirPermissaoEquipePagina("denuncias:ler");
  const params = await props.searchParams;
  const filtro = filtroEquipeSchema.parse({ q: params.q ?? "", estado: params.estado ?? "aberta", pagina: params.pagina ?? "1" });
  return <FilaDenuncias fila={listarDenunciasEquipe(filtro)} filtro={filtro} />;
}
