import type { Metadata } from "next";
import { FilaRiscos } from "@/components/equipe/fila-riscos";
import { filtroSinaisEquipeSchema } from "@/lib/api/equipe/contrato";
import { listarSinaisRiscoEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";

export const metadata: Metadata = { title: "Sinais para revisar" };

export default async function AdminRiscosPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await exigirPermissaoEquipePagina("riscos:ler");
  const params = await props.searchParams;
  const filtro = filtroSinaisEquipeSchema.parse({ q: params.q ?? "", tipo: params.tipo ?? "todos", estado: params.estado ?? "pendente", pagina: params.pagina ?? "1" });
  return <FilaRiscos fila={listarSinaisRiscoEquipe(filtro)} filtro={filtro} />;
}
