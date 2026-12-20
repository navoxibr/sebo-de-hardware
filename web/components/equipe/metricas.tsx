import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { MetricasEquipe, PeriodoMetricasEquipe } from "@/lib/api/equipe/contrato";

const rotulosPeriodo: Record<PeriodoMetricasEquipe, string> = { "7d": "Últimos 7 dias", "30d": "Últimos 30 dias", "90d": "Últimos 90 dias" };

export function MetricasEquipePainel({ metricas }: { metricas: MetricasEquipe }) {
  return (
    <section aria-labelledby="titulo-metricas">
      <div><h1 id="titulo-metricas" className="font-heading text-h1 [text-wrap:balance]">Métricas do Sebo</h1><p className="mt-2 text-tinta-suave [text-wrap:pretty]">Indicadores de venda e operação com definições visíveis.</p></div>
      <form action="/admin/metricas" method="get" className="mt-6 flex flex-wrap items-end gap-3">
        <Field className="w-full max-w-xs"><FieldLabel htmlFor="periodo-metricas">Período</FieldLabel><select id="periodo-metricas" name="periodo" defaultValue={metricas.periodo} className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-base text-tinta outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"><option value="7d">{rotulosPeriodo["7d"]}</option><option value="30d">{rotulosPeriodo["30d"]}</option><option value="90d">{rotulosPeriodo["90d"]}</option></select></Field>
        <Button type="submit" variant="outline">Atualizar período</Button>
      </form>
      <p className="mt-5 rounded-md border border-borda bg-superficie-alt px-4 py-3 text-sm text-tinta-suave">Ainda não há dados verificados de vendas e visitas para calcular estas métricas. Os valores aparecem quando uma base real for confirmada.</p>
      <ul aria-label="Métricas e definições" className="mt-5 divide-y divide-borda border-y border-borda md:hidden">
        {metricas.indicadores.map((indicador) => (
          <li key={indicador.id} className="flex flex-col gap-2 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-base font-semibold">{indicador.nome}</h2><Badge variant="outline">Sem dados</Badge></div>
            <p className="text-sm text-tinta-suave">{indicador.definicao}</p>
          </li>
        ))}
      </ul>
      <div className="mt-5 hidden md:block">
        <Table>
          <caption className="sr-only">Métricas para {rotulosPeriodo[metricas.periodo]}</caption>
          <TableHeader><TableRow><TableHead>Métrica</TableHead><TableHead>Valor</TableHead><TableHead>Definição</TableHead></TableRow></TableHeader>
          <TableBody>{metricas.indicadores.map((indicador) => <TableRow key={indicador.id}><TableHead scope="row" className="whitespace-normal">{indicador.nome}</TableHead><TableCell><Badge variant="outline">Sem dados</Badge></TableCell><TableCell className="min-w-64 whitespace-normal">{indicador.definicao}</TableCell></TableRow>)}</TableBody>
        </Table>
      </div>
      <p className="mt-4 text-sm text-tinta-suave">Comparação com período anterior indisponível até existir uma base confirmada para os dois períodos.</p>
    </section>
  );
}
