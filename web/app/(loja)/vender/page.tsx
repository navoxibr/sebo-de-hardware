import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { BadgePercent, Camera, Clock3, ShieldCheck, Truck } from "lucide-react";
import { publicacaoDeAnunciosAtiva } from "@/lib/anuncios/config";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Venda sua peça",
  description: "Prepare um anúncio de hardware usado com fotos, condição e testes declarados.",
};

function prazo(valor: number | undefined, unidade: string) {
  if (valor === undefined) return "A confirmar";
  return `${valor} ${unidade}${valor === 1 ? "" : "s"}`;
}

async function ConteudoVender() {
  await connection();
  let anuncios: Awaited<ReturnType<typeof api.regras>>["anuncios"];
  try {
    anuncios = (await api.regras()).anuncios;
  } catch {
    anuncios = undefined;
  }
  const ativa = publicacaoDeAnunciosAtiva();

  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-12 px-4 py-8 md:px-6 md:py-12">
      <section className="grid gap-8 rounded-bloco border border-border bg-papel p-6 md:grid-cols-[minmax(0,1.15fr)_minmax(16rem,0.85fr)] md:items-center md:p-10">
        <div className="flex flex-col items-start gap-5">
          <h1 className="max-w-[18ch] text-h1 text-pretty">Venda sua peça de hardware</h1>
          <p className="max-w-[58ch] text-lg text-tinta-suave">
            Monte um anúncio claro: condição, fotos, especificações e os testes que você fez. Você pode salvar o rascunho e voltar depois.
          </p>
          <Button size="lg" render={<Link href="/vender/anunciar" />}>{ativa ? "Começar anúncio" : "Criar rascunho"}</Button>
        </div>
        <div className="flex flex-col gap-4 border-t border-border pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-8">
          <h2 className="text-h3">O que acontece</h2>
          <ol className="flex flex-col gap-4">
            <li className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-papel-escuro text-sm font-semibold">1</span><span>Descreva a peça e informe o que você conseguiu testar.</span></li>
            <li className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-papel-escuro text-sm font-semibold">2</span><span>Confira a prévia no card e na página de produto.</span></li>
            <li className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-papel-escuro text-sm font-semibold">3</span><span>Entre e aprove sua identidade antes de publicar.</span></li>
          </ol>
        </div>
      </section>

      {!ativa ? (
        <p role="status" className="flex items-start gap-3 rounded-xl border border-border bg-papel-escuro p-4 text-sm">
          <Clock3 aria-hidden className="mt-0.5 size-5 shrink-0 text-petroleo" />
          <span>A publicação está desligada por configuração enquanto confirmamos as regras de venda. O rascunho continua disponível e não é enviado ao Back.</span>
        </p>
      ) : null}

      <section aria-labelledby="condicoes-venda" className="flex flex-col gap-6">
        <div>
          <h2 id="condicoes-venda" className="text-h2">Condições para vender</h2>
          <p className="mt-2 max-w-[65ch] text-tinta-suave">Taxas e prazos aparecem aqui quando a plataforma os publica. Não estimamos valores no rascunho.</p>
        </div>
        <dl className="grid gap-x-8 gap-y-5 border-y border-border py-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1"><dt className="flex items-center gap-2 text-sm text-tinta-suave"><BadgePercent aria-hidden className="size-5 shrink-0 text-petroleo" />Comissão</dt><dd className="font-semibold">{anuncios?.comissaoPercentual === undefined ? "A confirmar" : `${new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 2 }).format(anuncios.comissaoPercentual)} por venda`}</dd></div>
          <div className="flex flex-col gap-1"><dt className="flex items-center gap-2 text-sm text-tinta-suave"><Clock3 aria-hidden className="size-5 shrink-0 text-petroleo" />Revisão do anúncio</dt><dd className="font-semibold">{prazo(anuncios?.prazoRevisaoDias, "dia")}</dd></div>
          <div className="flex flex-col gap-1"><dt className="flex items-center gap-2 text-sm text-tinta-suave"><Truck aria-hidden className="size-5 shrink-0 text-petroleo" />Prazo de envio</dt><dd className="font-semibold">{prazo(anuncios?.prazoEnvioDias, "dia")}</dd></div>
          <div className="flex flex-col gap-1"><dt className="flex items-center gap-2 text-sm text-tinta-suave"><ShieldCheck aria-hidden className="size-5 shrink-0 text-petroleo" />Repasse</dt><dd className="font-semibold">{prazo(anuncios?.prazoRepasseDias, "dia")}</dd></div>
        </dl>
      </section>

      <section className="grid gap-6 border-t border-border pt-8 md:grid-cols-3">
        <div className="flex flex-col gap-2"><Camera aria-hidden className="size-5 text-petroleo" /><h2 className="font-semibold">Mostre a unidade</h2><p className="text-sm text-tinta-suave">Use fotos próprias, ordene como preferir e descreva cada imagem.</p></div>
        <div className="flex flex-col gap-2"><ShieldCheck aria-hidden className="size-5 text-petroleo" /><h2 className="font-semibold">Declare os testes</h2><p className="text-sm text-tinta-suave">Informe o que testou e registre qualquer ponto de atenção.</p></div>
        <div className="flex flex-col gap-2"><Clock3 aria-hidden className="size-5 text-petroleo" /><h2 className="font-semibold">Retome o rascunho</h2><p className="text-sm text-tinta-suave">Os dados ficam neste navegador até você retomar ou limpar o rascunho.</p></div>
      </section>
    </div>
  );
}

export default function Vender() {
  return <Suspense fallback={<p role="status" className="mx-auto max-w-loja px-4 py-12 text-sm text-tinta-suave">Carregando condições de venda…</p>}><ConteudoVender /></Suspense>;
}
