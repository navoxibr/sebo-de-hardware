import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatarPreco } from "@/lib/format";
import { rotuloMotivoDisputa } from "@/lib/pedido";
import type { AnuncioEquipe, DenunciaEquipe, DisputaEquipe, FiltroEquipe, PaginaEquipe } from "@/lib/api/equipe/contrato";

function dataHora(valor: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Bahia" }).format(new Date(valor));
}

function estadoRotulo(estado: string): string {
  const rotulos: Record<string, string> = {
    em_revisao: "Em revisão",
    aprovado: "Aprovado",
    reprovado: "Reprovado",
    suspenso: "Suspenso",
    aberta: "Aberta",
    em_analise: "Em análise",
    aguardando_resposta: "Aguardando resposta",
    decidida: "Decidida",
    confirmada: "Confirmada",
    arquivada: "Arquivada",
  };
  return rotulos[estado] ?? "Em análise";
}

function Filtros({ action, filtro, estados }: { action: string; filtro: FiltroEquipe; estados: { value: string; label: string }[] }) {
  return (
    <form action={action} method="get" className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.55fr)_auto]">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="busca-equipe" className="text-sm font-medium">Buscar</label>
        <input id="busca-equipe" name="q" type="search" maxLength={120} autoComplete="off" defaultValue={filtro.q} placeholder="Título, vendedor ou motivo…" className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-sm text-foreground placeholder:text-tinta-suave focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="estado-equipe" className="text-sm font-medium">Estado</label>
        <select id="estado-equipe" name="estado" defaultValue={filtro.estado} className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo">
          {estados.map((estado) => <option key={estado.value} value={estado.value}>{estado.label}</option>)}
        </select>
      </div>
      <div className="flex items-end">
        <Button type="submit" variant="outline" className="w-full sm:w-auto">Aplicar filtros</Button>
      </div>
    </form>
  );
}

function Paginacao({ base, filtro, pagina }: { base: string; filtro: FiltroEquipe; pagina: Pick<PaginaEquipe<unknown>, "pagina" | "paginas"> }) {
  if (pagina.paginas <= 1) return null;
  function href(numero: number) {
    const params = new URLSearchParams();
    if (filtro.q) params.set("q", filtro.q);
    if (filtro.estado !== "todos") params.set("estado", filtro.estado);
    params.set("pagina", String(numero));
    return `${base}?${params.toString()}`;
  }
  return (
    <Pagination className="mt-5 justify-end">
      <PaginationContent>
        <PaginationItem>{pagina.pagina > 1 ? <PaginationPrevious href={href(pagina.pagina - 1)} /> : <span className="px-3 py-2 text-sm text-tinta-suave">Anterior</span>}</PaginationItem>
        <PaginationItem><PaginationLink href={href(pagina.pagina)} isActive>{pagina.pagina}</PaginationLink></PaginationItem>
        <PaginationItem><span aria-live="polite" className="px-2 text-sm text-tinta-suave">de {pagina.paginas}</span></PaginationItem>
        <PaginationItem>{pagina.pagina < pagina.paginas ? <PaginationNext href={href(pagina.pagina + 1)} /> : <span className="px-3 py-2 text-sm text-tinta-suave">Próxima</span>}</PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

function SemResultados({ tipo }: { tipo: string }) {
  return <p className="mt-6 rounded-lg border border-borda px-4 py-6 text-sm text-tinta-suave">Nenhum {tipo} corresponde a estes filtros. Tente limpar a busca ou escolher outro estado.</p>;
}

export function FilaAnuncios({ fila, filtro }: { fila: PaginaEquipe<AnuncioEquipe>; filtro: FiltroEquipe }) {
  return (
    <section aria-labelledby="titulo-anuncios">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 id="titulo-anuncios" className="font-heading text-h1">Anúncios em revisão</h1>
          <p className="mt-2 text-tinta-suave">Decida o que pode aparecer no catálogo.</p>
        </div>
        <p className="text-sm tabular-nums text-tinta-suave"><strong className="text-foreground">{fila.total}</strong> {fila.total === 1 ? "anúncio" : "anúncios"} nesta fila</p>
      </div>
      <Filtros action="/admin" filtro={filtro} estados={[{ value: "todos", label: "Todos os estados" }, { value: "em_revisao", label: "Em revisão" }, { value: "aprovado", label: "Aprovados" }, { value: "reprovado", label: "Reprovados" }, { value: "suspenso", label: "Suspensos" }]} />
      {fila.itens.length ? (
        <>
          <div className="mt-5 hidden overflow-hidden rounded-lg border border-borda lg:block">
            <Table>
              <TableHeader><TableRow><TableHead>Anúncio</TableHead><TableHead>Vendedor</TableHead><TableHead>Motivo da revisão</TableHead><TableHead>Enviado em</TableHead><TableHead>Estado</TableHead><TableHead><span className="sr-only">Abrir caso</span></TableHead></TableRow></TableHeader>
              <TableBody>{fila.itens.map((anuncio) => (
                <TableRow key={anuncio.id}>
                  <TableCell className="min-w-52 whitespace-normal"><Link href={`/admin/anuncios/${anuncio.id}`} className="font-semibold text-petroleo underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo">{anuncio.titulo}</Link><span className="mt-1 block text-xs text-tinta-suave">{anuncio.categoria} · {anuncio.condicao}</span></TableCell>
                  <TableCell>{anuncio.vendedor}</TableCell>
                  <TableCell className="min-w-48 whitespace-normal">{anuncio.motivoRevisao}</TableCell>
                  <TableCell className="tabular-nums">{dataHora(anuncio.enviadoEm)}</TableCell>
                  <TableCell><Badge variant={anuncio.estado === "em_revisao" ? "secondary" : "outline"}>{estadoRotulo(anuncio.estado)}</Badge></TableCell>
                  <TableCell><Button render={<Link href={`/admin/anuncios/${anuncio.id}`} />} variant="outline" size="sm">Abrir</Button></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          </div>
          <ul className="mt-5 grid gap-3 lg:hidden" aria-label="Anúncios em revisão">
            {fila.itens.map((anuncio) => (
              <li key={anuncio.id} className="rounded-lg border border-borda p-4">
                <div className="flex flex-wrap items-start justify-between gap-2"><Link href={`/admin/anuncios/${anuncio.id}`} className="min-w-0 flex-1 font-semibold text-petroleo underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo">{anuncio.titulo}</Link><Badge variant="secondary">{estadoRotulo(anuncio.estado)}</Badge></div>
                <p className="mt-1 text-sm text-tinta-suave">{anuncio.categoria} · {anuncio.condicao}</p>
                <dl className="mt-4 grid gap-3 border-t border-borda pt-3 text-sm sm:grid-cols-2">
                  <div><dt className="text-tinta-suave">Vendedor</dt><dd className="font-medium">{anuncio.vendedor}</dd></div>
                  <div><dt className="text-tinta-suave">Enviado em</dt><dd className="tabular-nums">{dataHora(anuncio.enviadoEm)}</dd></div>
                  <div className="sm:col-span-2"><dt className="text-tinta-suave">Motivo da revisão</dt><dd>{anuncio.motivoRevisao}</dd></div>
                </dl>
                <Button render={<Link href={`/admin/anuncios/${anuncio.id}`} />} variant="outline" className="mt-4 w-full">Abrir anúncio</Button>
              </li>
            ))}
          </ul>
          <Paginacao base="/admin" filtro={filtro} pagina={fila} />
        </>
      ) : <SemResultados tipo="anúncio" />}
    </section>
  );
}

export function FilaDenuncias({ fila, filtro }: { fila: PaginaEquipe<DenunciaEquipe>; filtro: FiltroEquipe }) {
  return (
    <section aria-labelledby="titulo-denuncias">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 id="titulo-denuncias" className="font-heading text-h1">Denúncias</h1><p className="mt-2 text-tinta-suave">Confira o relato e o anúncio antes de registrar a decisão.</p></div>
        <p className="text-sm tabular-nums text-tinta-suave"><strong className="text-foreground">{fila.total}</strong> {fila.total === 1 ? "denúncia" : "denúncias"}</p>
      </div>
      <Filtros action="/admin/denuncias" filtro={filtro} estados={[{ value: "todos", label: "Todos os estados" }, { value: "aberta", label: "Abertas" }, { value: "confirmada", label: "Confirmadas" }, { value: "arquivada", label: "Arquivadas" }]} />
      {fila.itens.length ? <>
        <div className="mt-5 hidden overflow-hidden rounded-lg border border-borda lg:block">
          <Table><TableHeader><TableRow><TableHead>Anúncio</TableHead><TableHead>Relato</TableHead><TableHead>Enviada em</TableHead><TableHead>Estado</TableHead><TableHead><span className="sr-only">Abrir denúncia</span></TableHead></TableRow></TableHeader>
            <TableBody>{fila.itens.map((denuncia) => <TableRow key={denuncia.id}><TableCell className="min-w-56 whitespace-normal"><Link href={`/admin/denuncias/${denuncia.id}`} className="font-semibold text-petroleo underline-offset-4 hover:underline">{denuncia.anuncioTitulo}</Link><span className="mt-1 block text-xs text-tinta-suave">{denuncia.vendedor} · {denuncia.motivo}</span></TableCell><TableCell className="min-w-64 whitespace-normal">{denuncia.relato}</TableCell><TableCell className="tabular-nums">{dataHora(denuncia.enviadaEm)}</TableCell><TableCell><Badge variant={denuncia.estado === "aberta" ? "secondary" : "outline"}>{estadoRotulo(denuncia.estado)}</Badge></TableCell><TableCell><Button render={<Link href={`/admin/denuncias/${denuncia.id}`} />} variant="outline" size="sm">Abrir</Button></TableCell></TableRow>)}</TableBody>
          </Table>
        </div>
        <ul className="mt-5 grid gap-3 lg:hidden" aria-label="Denúncias">
          {fila.itens.map((denuncia) => <li key={denuncia.id} className="rounded-lg border border-borda p-4"><div className="flex flex-wrap items-start justify-between gap-2"><Link href={`/admin/denuncias/${denuncia.id}`} className="min-w-0 flex-1 font-semibold text-petroleo underline-offset-4 hover:underline">{denuncia.anuncioTitulo}</Link><Badge variant="secondary">{estadoRotulo(denuncia.estado)}</Badge></div><p className="mt-1 text-sm text-tinta-suave">{denuncia.vendedor} · {denuncia.motivo}</p><p className="mt-3 text-sm">{denuncia.relato}</p><p className="mt-3 text-xs tabular-nums text-tinta-suave">Enviada em {dataHora(denuncia.enviadaEm)}</p><Button render={<Link href={`/admin/denuncias/${denuncia.id}`} />} variant="outline" className="mt-4 w-full">Abrir denúncia</Button></li>)}
        </ul>
        <Paginacao base="/admin/denuncias" filtro={filtro} pagina={fila} />
      </> : <SemResultados tipo="denúncia" />}
    </section>
  );
}

export function FilaDisputas({ fila, filtro }: { fila: PaginaEquipe<DisputaEquipe>; filtro: FiltroEquipe }) {
  return (
    <section aria-labelledby="titulo-disputas">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 id="titulo-disputas" className="font-heading text-h1">Disputas</h1><p className="mt-2 text-tinta-suave">Leia a conversa e o histórico do pedido antes de decidir.</p></div><p className="text-sm tabular-nums text-tinta-suave"><strong className="text-foreground">{fila.total}</strong> {fila.total === 1 ? "disputa" : "disputas"}</p></div>
      <Filtros action="/admin/disputas" filtro={filtro} estados={[{ value: "todos", label: "Todos os estados" }, { value: "aberta", label: "Abertas" }, { value: "em_analise", label: "Em análise" }, { value: "aguardando_resposta", label: "Aguardando resposta" }, { value: "decidida", label: "Decididas" }]} />
      {fila.itens.length ? <>
        <div className="mt-5 hidden overflow-hidden rounded-lg border border-borda lg:block">
          <Table><TableHeader><TableRow><TableHead>Pedido e item</TableHead><TableHead>Motivo</TableHead><TableHead>Valor retido</TableHead><TableHead>Aberta em</TableHead><TableHead>Estado</TableHead><TableHead><span className="sr-only">Abrir disputa</span></TableHead></TableRow></TableHeader>
            <TableBody>{fila.itens.map((disputa) => <TableRow key={disputa.id}><TableCell className="min-w-56 whitespace-normal"><Link href={`/admin/disputas/${disputa.id}`} className="font-semibold text-petroleo underline-offset-4 hover:underline">Pedido #{disputa.pedidoId}</Link><span className="mt-1 block text-xs text-tinta-suave">{disputa.item}</span></TableCell><TableCell>{rotuloMotivoDisputa(disputa.motivo)}</TableCell><TableCell className="tabular-nums">{formatarPreco(disputa.valorRetido)}</TableCell><TableCell className="tabular-nums">{dataHora(disputa.criadaEm)}</TableCell><TableCell><Badge variant={disputa.estado === "decidida" ? "outline" : "secondary"}>{estadoRotulo(disputa.estado)}</Badge></TableCell><TableCell><Button render={<Link href={`/admin/disputas/${disputa.id}`} />} variant="outline" size="sm">Abrir</Button></TableCell></TableRow>)}</TableBody>
          </Table>
        </div>
        <ul className="mt-5 grid gap-3 lg:hidden" aria-label="Disputas">
          {fila.itens.map((disputa) => <li key={disputa.id} className="rounded-lg border border-borda p-4"><div className="flex flex-wrap items-start justify-between gap-2"><Link href={`/admin/disputas/${disputa.id}`} className="font-semibold text-petroleo underline-offset-4 hover:underline">Pedido #{disputa.pedidoId}</Link><Badge variant={disputa.estado === "decidida" ? "outline" : "secondary"}>{estadoRotulo(disputa.estado)}</Badge></div><p className="mt-1 text-sm text-tinta-suave">{disputa.item} · {rotuloMotivoDisputa(disputa.motivo)}</p><dl className="mt-3 grid grid-cols-2 gap-3 border-t border-borda pt-3 text-sm"><div><dt className="text-tinta-suave">Valor retido</dt><dd className="tabular-nums">{formatarPreco(disputa.valorRetido)}</dd></div><div><dt className="text-tinta-suave">Aberta em</dt><dd className="tabular-nums">{dataHora(disputa.criadaEm)}</dd></div></dl><Button render={<Link href={`/admin/disputas/${disputa.id}`} />} variant="outline" className="mt-4 w-full">Abrir disputa</Button></li>)}
        </ul>
        <Paginacao base="/admin/disputas" filtro={filtro} pagina={fila} />
      </> : <SemResultados tipo="disputa" />}
    </section>
  );
}
