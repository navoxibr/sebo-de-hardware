import Image from "next/image";
import Link from "next/link";
import { BlocosCategorias } from "@/components/home/blocos-categorias";
import { Hero } from "@/components/home/hero";
import { CardProduto } from "@/components/produto/card-produto";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { formatarPreco } from "@/lib/format";
import { FOTOS_HERO } from "@/lib/fotos";

const FAIXAS = [150, 300, 600, 1000];

const ETAPAS = [
  ["Anúncio", "O vendedor descreve a peça, seu estado e os testes realizados."],
  ["Ficha", "Confira as informações disponíveis antes de escolher."],
  ["Pagamento", "O valor fica protegido até você confirmar o recebimento."],
  ["Recebimento", "O prazo para contestar vem das regras da loja."],
] as const;

export default async function Home() {
  const [recentes, disponiveis, ofertas, faixas, regras] = await Promise.all([
    api.recentes(8),
    api.listar({ apenasDisponiveis: true, porPagina: 1 }),
    api.listar({ apenasDisponiveis: true, ordenar: "maior-economia", porPagina: 8 }),
    Promise.all(FAIXAS.map((f) => api.listar({ apenasDisponiveis: true, precoMax: f * 100, porPagina: 1 }))),
    api.regras(),
  ]);

  return (
    <>
      <div className="mx-auto w-full max-w-loja px-4 pt-6 md:px-6">
        <h1 className="sr-only">Peças de PC usadas com testes informados pelo vendedor.</h1>
        <Hero />
      </div>

      <section aria-labelledby="confianca" className="mx-auto mt-14 flex w-full max-w-loja flex-col gap-8 px-4 md:px-6 lg:mt-20 lg:flex-row lg:items-end lg:justify-between">
        <h2 id="confianca" className="max-w-[16ch] text-h2">Compre usado com confiança</h2>
        <dl className="grid grid-cols-2 gap-x-10 gap-y-6 sm:grid-cols-4">
          {[
            [String(disponiveis.total), "peças disponíveis"],
            [`${Math.round(regras.descontoPix * 100)}%`, "de desconto no Pix"],
            [`${regras.parcelas.at(-1)?.quantidade ?? 1}×`, "no cartão"],
            [`${regras.prazoContestacaoDias} dias`, "para contestar o recebimento"],
          ].map(([valor, rotulo]) => (
            <div key={rotulo} className="flex flex-col-reverse gap-1">
              <dt className="text-sm text-tinta-suave">{rotulo}</dt>
              <dd className="font-display text-4xl leading-none font-bold tabular-nums" style={{ fontStretch: "75%" }}>{valor}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mx-auto flex w-full max-w-loja flex-col gap-16 px-4 py-16 md:gap-20 md:px-6">
        <section aria-labelledby="cats" className="flex flex-col gap-6">
          <h2 id="cats" className="text-h2">Categorias</h2>
          <BlocosCategorias />
        </section>

        <section aria-labelledby="chegou" className="flex flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <h2 id="chegou" className="text-h2">Chegou essa semana</h2>
            <Link href="/busca?ordenar=recentes" className="text-sm font-semibold whitespace-nowrap text-primary underline">
              Ver tudo
            </Link>
          </div>
          <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none]">
            {recentes.map((p) => (
              <li key={p.id} className="w-[16rem] shrink-0 snap-start">
                <CardProduto produto={p} className="h-full" />
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="ofertas" className="flex flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <h2 id="ofertas" className="text-h2">Melhores ofertas</h2>
            <Link href="/ofertas" className="text-sm font-semibold whitespace-nowrap text-primary underline">
              Ver todas
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
            {ofertas.itens.map((p) => (
              <li key={p.id}>
                <CardProduto produto={p} className="h-full" />
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="teste" className="grid overflow-hidden rounded-[14px] bg-creme text-foreground lg:grid-cols-2">
          <div className="relative min-h-64 lg:min-h-full">
            <Image src={FOTOS_HERO[1]} alt="Computador montado com peças de informática" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="flex flex-col items-start gap-5 p-6 md:p-10">
            <h2 id="teste" className="text-h2">Como ler os testes das peças</h2>
            <ol className="flex flex-col gap-3">
              {ETAPAS.map(([titulo, texto], i) => (
                <li key={titulo} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-md bg-papel text-sm font-semibold tabular-nums">{i + 1}</span>
                  <p><span className="font-semibold">{titulo}.</span> {texto}</p>
                </li>
              ))}
            </ol>
            <Link href="/como-testamos" className={buttonVariants({ variant: "outline" })}>Sobre os testes</Link>
          </div>
        </section>

        <section aria-labelledby="faixa" className="flex flex-col gap-4">
          <h2 id="faixa" className="text-h2">Quanto você quer gastar?</h2>
          <ul className="flex flex-wrap gap-3">
            {FAIXAS.map((f, i) => (
              <li key={f}>
                <Link
                  href={`/busca?ate=${f}`}
                  className="flex items-center gap-3 rounded-md border border-border bg-papel px-4 py-3 transition-colors duration-(--dur-rapida) hover:border-petroleo/50"
                >
                  <span className="font-semibold tabular-nums">Até {formatarPreco(f * 100)}</span>
                  <span className="text-sm text-tinta-suave">{faixas[i].total} peças</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
