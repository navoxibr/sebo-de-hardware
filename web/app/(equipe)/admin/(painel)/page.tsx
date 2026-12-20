import type { Metadata } from "next";
import { FilaAnuncios } from "@/components/equipe/filas";
import { filtroEquipeSchema } from "@/lib/api/equipe/contrato";
import { listarAnunciosEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";

export const metadata: Metadata = { title: "Anúncios em revisão" };

export default async function AdminPage(props: PageProps<"/admin">) {
  await exigirPermissaoEquipePagina("anuncios:ler");
  const params = await props.searchParams;
  const filtro = filtroEquipeSchema.parse({ q: params.q ?? "", estado: params.estado ?? "em_revisao", pagina: params.pagina ?? "1" });
  const fila = listarAnunciosEquipe(filtro);
  return <FilaAnuncios fila={fila} filtro={filtro} />;
}
