import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { FiltroSinaisEquipe, PaginaEquipe, SinalRiscoEquipe, TipoSinalRiscoEquipe } from "@/lib/api/equipe/contrato";

const tipoRotulo: Record<TipoSinalRiscoEquipe, string> = {
  serial_repetido: "Serial repetido",
  preco_fora_curva: "Preço fora da faixa",
  foto_duplicada: "Foto repetida",
  contato_fora_plataforma: "Contato fora da plataforma",
  conta_nova_valor_alto: "Conta nova e item de valor alto",
  avaliacao_suspeita: "Avaliação para conferir",
};

function dataHora(valor: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Bahia" }).format(new Date(valor));
}

function prioridade(valor: number): string {
  return valor >= 90 ? "Prioridade alta" : valor >= 70 ? "Prioridade moderada" : "Prioridade regular";
}

function urlFiltro(filtro: FiltroSinaisEquipe, pagina: number): string {
  const params = new URLSearchParams();
  if (filtro.q) params.set("q", filtro.q);
  if (filtro.tipo !== "todos") params.set("tipo", filtro.tipo);
  if (filtro.estado !== "pendente") params.set("estado", filtro.estado);
  params.set("pagina", String(pagina));
  return `/admin/riscos?${params.toString()}`;
}

export function FilaRiscos({ fila, filtro }: { fila: PaginaEquipe<SinalRiscoEquipe>; filtro: FiltroSinaisEquipe }) {
  return (
    <section aria-labelledby="titulo-riscos">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 id="titulo-riscos" className="font-heading text-h1">Sinais para revisar</h1>
          <p className="mt-2 max-w-prose text-tinta-suave">Indícios para análise da equipe. Um sinal pede conferência; não confirma fraude.</p>
        </div>
        <p className="text-sm tabular-nums text-tinta-suave"><strong className="text-foreground">{fila.total}</strong> {fila.total === 1 ? "sinal" : "sinais"} nesta fila</p>
      </div>

      <form action="/admin/riscos" method="get" className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(11rem,0.65fr)_minmax(10rem,0.55fr)_auto]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="busca-risco" className="text-sm font-medium">Buscar</label>
          <input id="busca-risco" name="q" type="search" maxLength={120} autoComplete="off" defaultValue={filtro.q} placeholder="Anúncio, vendedor ou motivo…" className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-sm text-foreground placeholder:text-tinta-suave focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tipo-risco" className="text-sm font-medium">Tipo de sinal</label>
          <select id="tipo-risco" name="tipo" defaultValue={filtro.tipo} className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-foreground text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo">
            <option value="todos">Todos os tipos</option>
            {Object.entries(tipoRotulo).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="estado-risco" className="text-sm font-medium">Estado</label>
          <select id="estado-risco" name="estado" defaultValue={filtro.estado} className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-foreground text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo">
            <option value="pendente">Pendente</option>
            <option value="revisado">Revisado</option>
            <option value="todos">Todos os estados</option>
          </select>
        </div>
        <div className="flex items-end"><Button type="submit" variant="outline" className="w-full sm:w-auto">Aplicar filtros</Button></div>
      </form>

      {fila.itens.length ? (
        <>
          <div className="mt-5 hidden overflow-hidden rounded-lg border border-borda lg:block">
            <Table>
              <TableHeader><TableRow><TableHead>Anúncio</TableHead><TableHead>Indício</TableHead><TableHead>Recebido em</TableHead><TableHead>Estado</TableHead><TableHead><span className="sr-only">Abrir anúncio</span></TableHead></TableRow></TableHeader>
              <TableBody>{fila.itens.map((sinal) => (
                <TableRow key={sinal.id}>
                  <TableCell className="min-w-52 whitespace-normal"><Link href={`/admin/anuncios/${sinal.anuncioId}`} className="font-semibold text-petroleo underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo">{sinal.anuncioTitulo}</Link><span className="mt-1 block text-xs text-tinta-suave">{sinal.vendedor}</span></TableCell>
                  <TableCell className="min-w-64 whitespace-normal"><p className="font-medium">{tipoRotulo[sinal.tipo]}</p><p className="mt-1 text-sm text-tinta-suave">{sinal.explicacao}</p><p className="mt-1 text-xs text-tinta-suave">{prioridade(sinal.prioridade)}</p></TableCell>
                  <TableCell className="tabular-nums">{dataHora(sinal.recebidoEm)}</TableCell>
                  <TableCell><Badge variant={sinal.estado === "pendente" ? "secondary" : "outline"}>{sinal.estado === "pendente" ? "Pendente" : "Revisado"}</Badge></TableCell>
                  <TableCell><Button render={<Link href={`/admin/anuncios/${sinal.anuncioId}`} />} variant="outline" size="sm">Revisar</Button></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          </div>
          <ul className="mt-5 grid gap-3 lg:hidden" aria-label="Sinais de risco para revisar">
            {fila.itens.map((sinal) => <li key={sinal.id} className="rounded-lg border border-borda p-4">
              <div className="flex flex-wrap items-start justify-between gap-2"><Link href={`/admin/anuncios/${sinal.anuncioId}`} className="min-w-0 flex-1 font-semibold text-petroleo underline-offset-4 hover:underline">{sinal.anuncioTitulo}</Link><Badge variant={sinal.estado === "pendente" ? "secondary" : "outline"}>{sinal.estado === "pendente" ? "Pendente" : "Revisado"}</Badge></div>
              <p className="mt-1 text-sm text-tinta-suave">{sinal.vendedor}</p>
              <dl className="mt-4 grid gap-3 border-t border-borda pt-3 text-sm sm:grid-cols-2"><div><dt className="text-tinta-suave">Tipo de sinal</dt><dd className="font-medium">{tipoRotulo[sinal.tipo]}</dd></div><div><dt className="text-tinta-suave">Ordem sugerida</dt><dd>{prioridade(sinal.prioridade)}</dd></div><div className="sm:col-span-2"><dt className="text-tinta-suave">O que apareceu</dt><dd>{sinal.explicacao}</dd></div><div><dt className="text-tinta-suave">Recebido em</dt><dd className="tabular-nums">{dataHora(sinal.recebidoEm)}</dd></div></dl>
              <Button render={<Link href={`/admin/anuncios/${sinal.anuncioId}`} />} variant="outline" className="mt-4 w-full">Revisar anúncio</Button>
            </li>)}
          </ul>
          {fila.paginas > 1 ? <Pagination className="mt-5 justify-end"><PaginationContent><PaginationItem>{fila.pagina > 1 ? <PaginationPrevious href={urlFiltro(filtro, fila.pagina - 1)} /> : <span className="px-3 py-2 text-sm text-tinta-suave">Anterior</span>}</PaginationItem><PaginationItem><PaginationLink href={urlFiltro(filtro, fila.pagina)} isActive>{fila.pagina}</PaginationLink></PaginationItem><PaginationItem><span aria-live="polite" className="px-2 text-sm text-tinta-suave">de {fila.paginas}</span></PaginationItem><PaginationItem>{fila.pagina < fila.paginas ? <PaginationNext href={urlFiltro(filtro, fila.pagina + 1)} /> : <span className="px-3 py-2 text-sm text-tinta-suave">Próxima</span>}</PaginationItem></PaginationContent></Pagination> : null}
        </>
      ) : <p className="mt-6 rounded-lg border border-borda px-4 py-6 text-sm text-tinta-suave">Nenhum sinal corresponde a estes filtros. Tente limpar a busca ou escolher outro estado.</p>}
    </section>
  );
}
