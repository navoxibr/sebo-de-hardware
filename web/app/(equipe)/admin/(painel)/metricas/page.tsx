import type { Metadata } from "next";
import { MetricasEquipePainel } from "@/components/equipe/metricas";
import { periodoMetricasEquipeSchema } from "@/lib/api/equipe/contrato";
import { obterMetricasEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";

export const metadata: Metadata = { title: "Métricas do Sebo" };

export default async function MetricasEquipePage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await exigirPermissaoEquipePagina("metricas:ler");
  const params = await props.searchParams;
  const periodo = periodoMetricasEquipeSchema.safeParse(params.periodo);
  const metricas = obterMetricasEquipe(periodo.success ? periodo.data : "30d");
  return <MetricasEquipePainel metricas={metricas} />;
}
