import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LinhaDoTempoEventos } from "@/components/pedido/linha-do-tempo";
import { FormularioDisputa } from "@/components/equipe/formulario-disputa";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { obterDisputaEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";
import { rotuloMotivoDisputa } from "@/lib/pedido";

export const metadata: Metadata = { title: "Analisar disputa" };

const dataHora = (valor: string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Bahia" }).format(new Date(valor));
const estadoRotulo: Record<string, string> = { aberta: "Aberta", em_analise: "Em análise", aguardando_resposta: "Aguardando resposta", decidida: "Decidida" };
const preco = (centavos: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100);

export default async function AnalisarDisputaPage(props: PageProps<"/admin/disputas/[id]">) {
  await exigirPermissaoEquipePagina("disputas:ler");
  const { id } = await props.params;
  const disputa = obterDisputaEquipe(id);
  if (!disputa) notFound();

  return (
    <section aria-labelledby="titulo-disputa" className="flex flex-col gap-6">
      <div><Button render={<Link href="/admin/disputas" />} variant="ghost" size="sm" className="-ml-2">Voltar às disputas</Button><div className="mt-4 flex flex-wrap items-start justify-between gap-3"><div><h1 id="titulo-disputa" className="font-heading text-h1">Pedido #{disputa.pedidoId}</h1><p className="mt-2 text-tinta-suave">{disputa.item}</p></div><Badge variant={disputa.estado === "decidida" ? "outline" : "secondary"}>{estadoRotulo[disputa.estado] ?? "Em análise"}</Badge></div></div>
      <div className="grid gap-7 xl:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)]">
        <div className="flex flex-col gap-7">
          <section aria-labelledby="dados-disputa"><h2 id="dados-disputa" className="text-lg font-semibold">Resumo da disputa</h2><dl className="mt-3 grid gap-x-6 gap-y-4 border-y border-borda py-4 sm:grid-cols-2"><div><dt className="text-sm text-tinta-suave">Comprador</dt><dd className="mt-1 font-medium">{disputa.comprador}</dd></div><div><dt className="text-sm text-tinta-suave">Vendedor</dt><dd className="mt-1 font-medium">{disputa.vendedor}</dd></div><div><dt className="text-sm text-tinta-suave">Motivo</dt><dd className="mt-1 font-medium">{rotuloMotivoDisputa(disputa.motivo)}</dd></div><div><dt className="text-sm text-tinta-suave">Aberta em</dt><dd className="mt-1 tabular-nums">{dataHora(disputa.criadaEm)}</dd></div><div><dt className="text-sm text-tinta-suave">Valor do pedido</dt><dd className="mt-1 tabular-nums">{preco(disputa.valorPedido)}</dd></div><div><dt className="text-sm text-tinta-suave">Valor retido</dt><dd className="mt-1 tabular-nums">{preco(disputa.valorRetido)}</dd></div><div className="sm:col-span-2"><dt className="text-sm text-tinta-suave">Descrição enviada</dt><dd className="mt-1 max-w-prose whitespace-pre-wrap break-words">{disputa.descricao}</dd></div></dl></section>
          <section aria-labelledby="historico-ticket"><h2 id="historico-ticket" className="text-lg font-semibold">Histórico do ticket</h2><ol className="mt-3 flex flex-col divide-y divide-borda border-y border-borda">{disputa.mensagens.map((mensagem) => <li key={mensagem.id} className="py-4"><div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><p className="font-medium">{mensagem.nome} <span className="font-normal text-tinta-suave">· {mensagem.canal === "email" ? "e-mail" : mensagem.autor === "equipe" ? "equipe" : mensagem.autor}</span></p><time dateTime={mensagem.enviadaEm} className="text-sm tabular-nums text-tinta-suave">{dataHora(mensagem.enviadaEm)}</time></div><p className="mt-2 whitespace-pre-wrap break-words">{mensagem.texto}</p></li>)}</ol><p className="mt-2 text-xs text-tinta-suave">Mensagens são exibidas como texto simples. Anexos e HTML de e-mail não são renderizados.</p></section>
          <LinhaDoTempoEventos eventos={disputa.historico} titulo="Histórico do pedido" id="historico-pedido-equipe" />
        </div>
        <div className="xl:border-l xl:border-borda xl:pl-6">
          {disputa.decisao ? <section aria-labelledby="resolucao-registrada" className="border-t border-borda pt-5"><h2 id="resolucao-registrada" className="text-lg font-semibold">Resolução registrada</h2><p className="mt-3 font-medium">{disputa.decisao.resultado === "reembolso_integral" ? "Reembolso integral ao comprador" : disputa.decisao.resultado === "reembolso_parcial" ? "Reembolso parcial ao comprador" : "Valor liberado ao vendedor"}</p><p className="mt-2 tabular-nums">Valor de reembolso: {preco(disputa.decisao.reembolso)}</p><p className="mt-3 break-words">{disputa.decisao.motivo}</p><p className="mt-3 text-sm text-tinta-suave">Decidida por {disputa.decisao.decididaPor} em {dataHora(disputa.decisao.decididaEm)}</p></section> : <FormularioDisputa id={disputa.id} valorRetido={disputa.valorRetido} />}
        </div>
      </div>
    </section>
  );
}
