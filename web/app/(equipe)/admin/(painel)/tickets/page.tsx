import type { Metadata } from "next";
import { FilaTickets } from "@/components/equipe/fila-tickets";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";
import { filtroTicketsEquipeSchema } from "@/lib/api/equipe/contrato";
import { listarTicketsEquipe, obterDisputaEquipe } from "@/lib/api/equipe/mock";
import { temPermissaoEquipe } from "@/lib/equipe/permissoes";

export const metadata: Metadata = { title: "Chamados de suporte" };

export default async function AdminTicketsPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sessao = await exigirPermissaoEquipePagina("tickets:ler");
  const params = await props.searchParams;
  const filtro = filtroTicketsEquipeSchema.parse({ q: params.q ?? "", estado: params.estado ?? "todos", responsavel: params.responsavel ?? "todos", disputa: params.disputa ?? "todos", pagina: params.pagina ?? "1" });
  const fila = listarTicketsEquipe(filtro);
  const idSolicitado = Array.isArray(params.ticket) ? params.ticket[0] : params.ticket;
  const ticketSelecionado = fila.itens.find((ticket) => ticket.id === idSolicitado) ?? fila.itens[0] ?? null;
  const disputa = ticketSelecionado?.disputaId ? obterDisputaEquipe(ticketSelecionado.disputaId) : null;
  return <FilaTickets fila={fila} filtro={filtro} ticketSelecionado={ticketSelecionado} disputa={disputa} podeResolverDisputa={temPermissaoEquipe(sessao.papel, "disputas:decidir")} />;
}
