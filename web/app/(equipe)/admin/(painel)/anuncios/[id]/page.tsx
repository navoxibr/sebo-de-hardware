import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormularioDecisaoEquipe } from "@/components/equipe/formulario-decisao";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { obterAnuncioEquipe, obterSinaisRiscoAnuncioEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";

export const metadata: Metadata = { title: "Revisar anúncio" };

const estados: Record<string, string> = { em_revisao: "Em revisão", aprovado: "Aprovado", reprovado: "Reprovado", suspenso: "Suspenso" };
const tiposSinal: Record<string, string> = { serial_repetido: "Serial repetido", preco_fora_curva: "Preço fora da faixa", foto_duplicada: "Foto repetida", contato_fora_plataforma: "Contato fora da plataforma", conta_nova_valor_alto: "Conta nova e item de valor alto", avaliacao_suspeita: "Avaliação para conferir" };
const dataHora = (valor: string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Bahia" }).format(new Date(valor));

export default async function RevisarAnuncioPage(props: PageProps<"/admin/anuncios/[id]">) {
  await exigirPermissaoEquipePagina("anuncios:ler");
  const { id } = await props.params;
  const anuncio = obterAnuncioEquipe(id);
  if (!anuncio) notFound();
  const sinais = obterSinaisRiscoAnuncioEquipe(id);

  const acoes = anuncio.estado === "em_revisao"
    ? [{ valor: "aprovar", rotulo: "Aprovar anúncio", resultado: "Aprovado" }, { valor: "reprovar", rotulo: "Reprovar anúncio", resultado: "Reprovado" }]
    : anuncio.estado === "aprovado"
      ? [{ valor: "suspender", rotulo: "Suspender anúncio", resultado: "Suspenso" }]
      : [];

  return (
    <section aria-labelledby="titulo-anuncio" className="flex flex-col gap-6">
      <div>
        <Button render={<Link href="/admin" />} variant="ghost" size="sm" className="-ml-2">Voltar à revisão</Button>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div><h1 id="titulo-anuncio" className="font-heading text-h1">{anuncio.titulo}</h1><p className="mt-2 text-tinta-suave">{anuncio.categoria} · {anuncio.condicao}</p></div>
          <Badge variant={anuncio.estado === "em_revisao" ? "secondary" : "outline"}>{estados[anuncio.estado]}</Badge>
        </div>
      </div>
      <div className="grid gap-7 xl:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="contexto-anuncio">
            <h2 id="contexto-anuncio" className="text-lg font-semibold">Contexto da revisão</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-4 border-y border-borda py-4 sm:grid-cols-2">
              <div><dt className="text-sm text-tinta-suave">Vendedor</dt><dd className="mt-1 font-medium">{anuncio.vendedor}</dd></div>
              <div><dt className="text-sm text-tinta-suave">Enviado em</dt><dd className="mt-1 tabular-nums">{dataHora(anuncio.enviadoEm)}</dd></div>
              <div className="sm:col-span-2"><dt className="text-sm text-tinta-suave">Motivo da revisão</dt><dd className="mt-1 font-medium">{anuncio.motivoRevisao}</dd></div>
              <div className="sm:col-span-2"><dt className="text-sm text-tinta-suave">Descrição recebida</dt><dd className="mt-1 max-w-prose whitespace-pre-wrap break-words">{anuncio.descricao}</dd></div>
            </dl>
          </section>
          {sinais.length ? <section aria-labelledby="sinais-anuncio"><h2 id="sinais-anuncio" className="text-lg font-semibold">Sinais para conferir</h2><p className="mt-1 text-sm text-tinta-suave">São indícios para análise e não confirmam fraude.</p><ul className="mt-3 flex flex-col divide-y divide-borda border-y border-borda">{sinais.map((sinal) => <li key={sinal.id} className="py-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{tiposSinal[sinal.tipo]}</p><Badge variant={sinal.estado === "pendente" ? "secondary" : "outline"}>{sinal.estado === "pendente" ? "Pendente" : "Revisado"}</Badge></div><p className="mt-2 text-sm text-tinta-suave">{sinal.explicacao}</p></li>)}</ul></section> : null}
          {anuncio.decisoes.length ? <section aria-labelledby="historico-anuncio"><h2 id="historico-anuncio" className="text-lg font-semibold">Histórico de decisões</h2><ol className="mt-3 flex flex-col gap-4 border-t border-borda pt-4">{anuncio.decisoes.map((decisao, indice) => <li key={`${decisao.decididaEm}-${indice}`} className="border-b border-borda pb-4"><p className="font-medium">{({ aprovar: "Aprovado", reprovar: "Reprovado", suspender: "Suspenso" } as const)[decisao.acao]} · {decisao.decididaPor}</p><p className="mt-1 text-sm text-tinta-suave">{dataHora(decisao.decididaEm)}</p><p className="mt-2 break-words">{decisao.motivo}</p></li>)}</ol></section> : null}
        </div>
        <div className="xl:border-l xl:border-borda xl:pl-6">
          {acoes.length ? <FormularioDecisaoEquipe endpoint={`/api/equipe/anuncios/${anuncio.id}/decisao`} titulo="Decidir anúncio" estadoAtual={estados[anuncio.estado]} acoes={acoes} /> : <p className="rounded-lg border border-borda p-4 text-sm text-tinta-suave">Este anúncio já recebeu uma decisão. O registro permanece disponível para consulta.</p>}
        </div>
      </div>
    </section>
  );
}
