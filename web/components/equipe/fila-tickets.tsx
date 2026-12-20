import Link from "next/link";
import { AtualizarTicket } from "@/components/equipe/atualizar-ticket";
import { FormularioDisputa } from "@/components/equipe/formulario-disputa";
import { LinhaDoTempoEventos } from "@/components/pedido/linha-do-tempo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import type { DisputaEquipe, FiltroTicketsEquipe, PaginaEquipe, TicketEquipe } from "@/lib/api/equipe/contrato";
import { RESPONSAVEIS_TICKET_EQUIPE } from "@/lib/api/equipe/mock";

const estadoRotulo: Record<TicketEquipe["estado"], string> = {
  aberto: "Aberto",
  em_atendimento: "Em atendimento",
  aguardando_cliente: "Aguardando cliente",
  resolvido: "Resolvido",
};

function dataHora(valor: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Bahia" }).format(new Date(valor));
}

function hrefComFiltro(filtro: FiltroTicketsEquipe, ticket?: string, pagina = filtro.pagina): string {
  const params = new URLSearchParams();
  if (filtro.q) params.set("q", filtro.q);
  if (filtro.estado !== "todos") params.set("estado", filtro.estado);
  if (filtro.responsavel !== "todos") params.set("responsavel", filtro.responsavel);
  if (filtro.disputa !== "todos") params.set("disputa", filtro.disputa);
  params.set("pagina", String(pagina));
  if (ticket) params.set("ticket", ticket);
  return `/admin/tickets?${params.toString()}`;
}

function faixaEstado(estado: TicketEquipe["estado"]): "secondary" | "outline" {
  return estado === "resolvido" ? "outline" : "secondary";
}

function ConversaTicket({ ticket, disputa }: { ticket: TicketEquipe; disputa: DisputaEquipe | null }) {
  const mensagens = disputa?.mensagens ?? ticket.mensagens;
  return (
    <section aria-labelledby="titulo-conversa">
      <h3 id="titulo-conversa" className="text-lg font-semibold">Histórico do chamado</h3>
      {mensagens.length ? <ol className="mt-3 flex flex-col divide-y divide-borda border-y border-borda">{mensagens.map((mensagem) => <li key={mensagem.id} className="py-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><p className="font-medium">{mensagem.nome} <span className="font-normal text-tinta-suave">· {mensagem.canal === "email" ? "e-mail" : mensagem.autor === "equipe" ? "equipe" : mensagem.autor}</span></p><time dateTime={mensagem.enviadaEm} className="text-sm tabular-nums text-tinta-suave">{dataHora(mensagem.enviadaEm)}</time></div>
        <p className="mt-2 whitespace-pre-wrap break-words">{mensagem.texto}</p>
      </li>)}</ol> : <p className="mt-3 text-sm text-tinta-suave">Ainda não há mensagens neste chamado.</p>}
      <p className="mt-2 text-xs text-tinta-suave">Mensagens de e-mail aparecem como texto simples. Anexos e HTML não são abertos neste painel.</p>
    </section>
  );
}

export function FilaTickets({
  fila,
  filtro,
  ticketSelecionado,
  disputa,
  podeResolverDisputa,
}: {
  fila: PaginaEquipe<TicketEquipe>;
  filtro: FiltroTicketsEquipe;
  ticketSelecionado: TicketEquipe | null;
  disputa: DisputaEquipe | null;
  podeResolverDisputa: boolean;
}) {
  return (
    <section aria-labelledby="titulo-tickets">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 id="titulo-tickets" className="font-heading text-h1">Chamados de suporte</h1><p className="mt-2 max-w-prose text-tinta-suave">Acompanhe os relatos, responsáveis e disputas vinculadas.</p></div>
        <p className="text-sm tabular-nums text-tinta-suave"><strong className="text-foreground">{fila.total}</strong> {fila.total === 1 ? "chamado" : "chamados"}</p>
      </div>

      <form action="/admin/tickets" method="get" className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(9rem,0.55fr)_minmax(10rem,0.65fr)_minmax(10rem,0.65fr)_auto]">
        <div className="flex flex-col gap-1.5"><label htmlFor="busca-ticket" className="text-sm font-medium">Buscar</label><input id="busca-ticket" name="q" type="search" maxLength={120} autoComplete="off" defaultValue={filtro.q} placeholder="Assunto ou solicitante…" className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-sm placeholder:text-tinta-suave focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo" /></div>
        <div className="flex flex-col gap-1.5"><label htmlFor="estado-ticket" className="text-sm font-medium">Estado</label><select id="estado-ticket" name="estado" defaultValue={filtro.estado} className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-foreground text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo"><option value="todos">Todos os estados</option><option value="aberto">Aberto</option><option value="em_atendimento">Em atendimento</option><option value="aguardando_cliente">Aguardando cliente</option><option value="resolvido">Resolvido</option></select></div>
        <div className="flex flex-col gap-1.5"><label htmlFor="responsavel-ticket" className="text-sm font-medium">Responsável</label><select id="responsavel-ticket" name="responsavel" defaultValue={filtro.responsavel} className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-foreground text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo"><option value="todos">Todas as pessoas</option><option value="sem_responsavel">Sem responsável</option>{RESPONSAVEIS_TICKET_EQUIPE.map((nome) => <option key={nome} value={nome}>{nome}</option>)}</select></div>
        <div className="flex flex-col gap-1.5"><label htmlFor="vinculo-ticket" className="text-sm font-medium">Vínculo com disputa</label><select id="vinculo-ticket" name="disputa" defaultValue={filtro.disputa} className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-foreground text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo"><option value="todos">Todos</option><option value="com_disputa">Com disputa</option><option value="sem_disputa">Sem disputa</option></select></div>
        <div className="flex items-end"><Button type="submit" variant="outline" className="w-full">Aplicar filtros</Button></div>
      </form>

      <div className="mt-5 grid gap-7 xl:grid-cols-[minmax(15rem,0.68fr)_minmax(0,1.32fr)]">
        <aside aria-label="Fila de tickets" className="min-w-0">
          {fila.itens.length ? <ol className="divide-y divide-borda border-y border-borda" aria-label="Chamados encontrados">{fila.itens.map((ticket) => {
            const selecionado = ticketSelecionado?.id === ticket.id;
            return <li key={ticket.id}>
              <Link href={hrefComFiltro(filtro, ticket.id)} scroll={false} aria-current={selecionado ? "true" : undefined} className={`block rounded-md px-3 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo ${selecionado ? "bg-superficie-alt" : "hover:bg-superficie-alt"}`}>
                <span className="flex flex-wrap items-start justify-between gap-2"><span className="min-w-0 font-semibold">{ticket.assunto}</span><Badge variant={faixaEstado(ticket.estado)}>{estadoRotulo[ticket.estado]}</Badge></span>
                <span className="mt-1 block text-sm text-tinta-suave">{ticket.solicitante} · {ticket.responsavel ?? "Sem responsável"}</span>
                <span className="mt-2 block text-xs tabular-nums text-tinta-suave">{ticket.disputaId ? `Disputa ${ticket.disputaId}` : "Sem disputa vinculada"} · {dataHora(ticket.criadoEm)}</span>
              </Link>
            </li>;
          })}</ol> : <p className="rounded-lg border border-borda px-4 py-6 text-sm text-tinta-suave">Nenhum ticket corresponde a estes filtros. Tente alterar os filtros.</p>}
          {fila.paginas > 1 ? <Pagination className="mt-4 justify-start"><PaginationContent><PaginationItem>{fila.pagina > 1 ? <PaginationPrevious href={hrefComFiltro(filtro, undefined, fila.pagina - 1)} /> : <span className="px-3 py-2 text-sm text-tinta-suave">Anterior</span>}</PaginationItem><PaginationItem><PaginationLink href={hrefComFiltro(filtro, ticketSelecionado?.id)} isActive>{fila.pagina}</PaginationLink></PaginationItem><PaginationItem><span aria-live="polite" className="px-2 text-sm text-tinta-suave">de {fila.paginas}</span></PaginationItem><PaginationItem>{fila.pagina < fila.paginas ? <PaginationNext href={hrefComFiltro(filtro, undefined, fila.pagina + 1)} /> : <span className="px-3 py-2 text-sm text-tinta-suave">Próxima</span>}</PaginationItem></PaginationContent></Pagination> : null}
        </aside>

        {ticketSelecionado ? <article aria-labelledby="titulo-ticket-selecionado" className="min-w-0 border-t border-borda pt-5 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm text-tinta-suave">Chamado {ticketSelecionado.id}</p><h2 id="titulo-ticket-selecionado" className="mt-1 font-heading text-2xl font-semibold">{ticketSelecionado.assunto}</h2></div><Badge variant={faixaEstado(ticketSelecionado.estado)}>{estadoRotulo[ticketSelecionado.estado]}</Badge></div>
          <dl className="mt-4 grid gap-x-5 gap-y-3 border-y border-borda py-4 text-sm sm:grid-cols-2"><div><dt className="text-tinta-suave">Solicitante</dt><dd className="mt-1 font-medium">{ticketSelecionado.solicitante}</dd></div><div><dt className="text-tinta-suave">Responsável</dt><dd className="mt-1 font-medium">{ticketSelecionado.responsavel ?? "Sem responsável"}</dd></div><div><dt className="text-tinta-suave">Aberto em</dt><dd className="mt-1 tabular-nums">{dataHora(ticketSelecionado.criadoEm)}</dd></div><div><dt className="text-tinta-suave">Disputa vinculada</dt><dd className="mt-1">{ticketSelecionado.disputaId ? <Link href={`/admin/disputas/${ticketSelecionado.disputaId}`} className="text-petroleo underline-offset-4 hover:underline">{ticketSelecionado.disputaId}</Link> : "Nenhuma"}</dd></div></dl>
          <div className="mt-5"><ConversaTicket ticket={ticketSelecionado} disputa={disputa} /></div>
          {disputa ? <div className="mt-6"><LinhaDoTempoEventos eventos={disputa.historico} titulo="Histórico do pedido" id={`historico-${ticketSelecionado.id}`} /></div> : null}
          <div className="mt-6"><AtualizarTicket key={ticketSelecionado.id} id={ticketSelecionado.id} estadoAtual={ticketSelecionado.estado} responsavelAtual={ticketSelecionado.responsavel} responsaveis={RESPONSAVEIS_TICKET_EQUIPE} /></div>
          {disputa ? <div className="mt-6">{disputa.decisao ? <section aria-labelledby="resolucao-ticket" className="border-t border-borda pt-5"><h3 id="resolucao-ticket" className="text-lg font-semibold">Resolução da disputa</h3><p className="mt-3 font-medium">{disputa.decisao.resultado === "reembolso_integral" ? "Reembolso integral ao comprador" : disputa.decisao.resultado === "reembolso_parcial" ? "Reembolso parcial ao comprador" : "Valor liberado ao vendedor"}</p><p className="mt-2 tabular-nums">Valor de reembolso: {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(disputa.decisao.reembolso / 100)}</p><p className="mt-3 break-words">{disputa.decisao.motivo}</p><p className="mt-3 text-sm text-tinta-suave">Decidida por {disputa.decisao.decididaPor} em {dataHora(disputa.decisao.decididaEm)}</p></section> : podeResolverDisputa ? <FormularioDisputa id={disputa.id} valorRetido={disputa.valorRetido} /> : <p className="rounded-lg border border-borda px-4 py-4 text-sm text-tinta-suave">A resolução financeira da disputa exige permissão de Admin. O suporte pode atualizar o ticket e encaminhá-lo.</p>}</div> : null}
          {ticketSelecionado.historico.length ? <section aria-labelledby="historico-acoes-ticket" className="mt-6 border-t border-borda pt-5"><h3 id="historico-acoes-ticket" className="text-lg font-semibold">Alterações do chamado</h3><ol className="mt-3 flex flex-col gap-3">{ticketSelecionado.historico.map((registro, indice) => <li key={`${registro.decididaEm}-${indice}`} className="text-sm"><p className="font-medium">{registro.acao} · {registro.decididaPor}</p><p className="mt-1 text-tinta-suave">{registro.motivo}</p><time dateTime={registro.decididaEm} className="mt-1 block text-xs tabular-nums text-tinta-suave">{dataHora(registro.decididaEm)}</time></li>)}</ol></section> : null}
        </article> : null}
      </div>
    </section>
  );
}
