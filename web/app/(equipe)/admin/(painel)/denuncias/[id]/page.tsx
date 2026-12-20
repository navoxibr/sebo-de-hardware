import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormularioDecisaoEquipe } from "@/components/equipe/formulario-decisao";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { obterDenunciaEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";

export const metadata: Metadata = { title: "Analisar denúncia" };

const dataHora = (valor: string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Bahia" }).format(new Date(valor));

export default async function AnalisarDenunciaPage(props: PageProps<"/admin/denuncias/[id]">) {
  await exigirPermissaoEquipePagina("denuncias:ler");
  const { id } = await props.params;
  const denuncia = obterDenunciaEquipe(id);
  if (!denuncia) notFound();
  const acoes = denuncia.estado === "aberta"
    ? [{ valor: "confirmar", rotulo: "Confirmar denúncia", resultado: "Confirmada" }, { valor: "arquivar", rotulo: "Arquivar denúncia", resultado: "Arquivada" }]
    : [];
  const estado = denuncia.estado === "aberta" ? "Aberta" : denuncia.estado === "confirmada" ? "Confirmada" : "Arquivada";

  return (
    <section aria-labelledby="titulo-denuncia" className="flex flex-col gap-6">
      <div>
        <Button render={<Link href="/admin/denuncias" />} variant="ghost" size="sm" className="-ml-2">Voltar às denúncias</Button>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3"><div><h1 id="titulo-denuncia" className="font-heading text-h1">Denúncia do anúncio</h1><p className="mt-2 text-tinta-suave">{denuncia.anuncioTitulo}</p></div><Badge variant={denuncia.estado === "aberta" ? "secondary" : "outline"}>{estado}</Badge></div>
      </div>
      <div className="grid gap-7 xl:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
        <div>
          <h2 className="text-lg font-semibold">Relato recebido</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-4 border-y border-borda py-4 sm:grid-cols-2">
            <div><dt className="text-sm text-tinta-suave">Vendedor</dt><dd className="mt-1 font-medium">{denuncia.vendedor}</dd></div>
            <div><dt className="text-sm text-tinta-suave">Denunciante</dt><dd className="mt-1 font-medium">{denuncia.denunciante}</dd></div>
            <div><dt className="text-sm text-tinta-suave">Motivo</dt><dd className="mt-1 font-medium">{denuncia.motivo}</dd></div>
            <div><dt className="text-sm text-tinta-suave">Enviada em</dt><dd className="mt-1 tabular-nums">{dataHora(denuncia.enviadaEm)}</dd></div>
            <div className="sm:col-span-2"><dt className="text-sm text-tinta-suave">Descrição</dt><dd className="mt-1 max-w-prose whitespace-pre-wrap break-words">{denuncia.relato}</dd></div>
          </dl>
          {denuncia.decisoes.length ? <section aria-labelledby="historico-denuncia" className="mt-6"><h2 id="historico-denuncia" className="text-lg font-semibold">Histórico de decisões</h2><ol className="mt-3 flex flex-col gap-4 border-t border-borda pt-4">{denuncia.decisoes.map((decisao, indice) => <li key={`${decisao.decididaEm}-${indice}`} className="border-b border-borda pb-4"><p className="font-medium">{decisao.acao === "confirmar" ? "Denúncia confirmada" : "Denúncia arquivada"} · {decisao.decididaPor}</p><p className="mt-1 text-sm text-tinta-suave">{dataHora(decisao.decididaEm)}</p><p className="mt-2 break-words">{decisao.motivo}</p></li>)}</ol></section> : null}
        </div>
        <div className="xl:border-l xl:border-borda xl:pl-6">{acoes.length ? <FormularioDecisaoEquipe endpoint={`/api/equipe/denuncias/${denuncia.id}/decisao`} titulo="Decidir denúncia" estadoAtual={estado} acoes={acoes} /> : <p className="rounded-lg border border-borda p-4 text-sm text-tinta-suave">Esta denúncia já recebeu uma decisão. O registro permanece disponível para consulta.</p>}</div>
      </div>
    </section>
  );
}
