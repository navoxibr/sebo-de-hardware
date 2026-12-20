import type { Metadata } from "next";
import { FilaDisputas } from "@/components/equipe/filas";
import { filtroEquipeSchema } from "@/lib/api/equipe/contrato";
import { listarDisputasEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";

export const metadata: Metadata = { title: "Disputas" };

export default async function DisputasPage(props: PageProps<"/admin/disputas">) {
  await exigirPermissaoEquipePagina("disputas:ler");
  const params = await props.searchParams;
  const filtro = filtroEquipeSchema.parse({ q: params.q ?? "", estado: params.estado ?? "todos", pagina: params.pagina ?? "1" });
  return <FilaDisputas fila={listarDisputasEquipe(filtro)} filtro={filtro} />;
}
