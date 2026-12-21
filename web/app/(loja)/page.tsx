import Image from "next/image";
import Link from "next/link";
import { BlocosCategorias } from "@/components/home/blocos-categorias";
import { BuscaGpu } from "@/components/home/busca-gpu";
import { Hero } from "@/components/home/hero";
import { CardProduto } from "@/components/produto/card-produto";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { formatarPreco } from "@/lib/format";
import { FOTOS_HERO } from "@/lib/fotos";

const FAIXAS = [150, 300, 600, 1000];
const EM_MODO_MOCK = (process.env.SEBO_API_MODO?.trim().toLowerCase() || "mock") === "mock";

const DIFERENCIAIS = EM_MODO_MOCK
  ? [
      ["Dinheiro em custódia", "No mock, o valor fica retido até a confirmação do recebimento."],
      ["Venda entre pessoas", "Cada anúncio é publicado por um vendedor com condição e testes informados."],
      ["Disputa protegida", "A demonstração considera até 7 dias para contestar após o recebimento."],
    ]
  : [
      ["Pagamento com regras claras", "Confira as condições de liberação antes de concluir o pedido."],
      ["Venda entre pessoas", "Cada anúncio é publicado por um vendedor com condição e testes informados."],
      ["Prazo de contestação", "Consulte as regras aplicáveis antes de concluir a compra."],
    ];

const ETAPAS = [
  ["Anúncio", "O vendedor descreve a peça, seu estado e os testes realizados."],
  ["Ficha", "Confira as informações disponíveis antes de escolher."],
  ["Pagamento", "Veja as formas de pagamento e as condições antes de concluir."],
  ["Recebimento", "Consulte as regras e os prazos de recebimento antes de comprar."],
] as const;

export default async function Home() {
  const [recentes, ofertas, faixas] = await Promise.all([
    api.recentes(8),
    api.listar({ apenasDisponiveis: true, ordenar: "maior-economia", porPagina: 8 }),
    Promise.all(FAIXAS.map((f) => api.listar({ apenasDisponiveis: true, precoMax: f * 100, porPagina: 1 }))),
  ]);

  return (
    <>
      <div className="mx-auto w-full max-w-loja px-4 pt-6 md:px-6">
        <h1 className="sr-only">Peças de PC usadas com testes informados pelo vendedor.</h1>
        <Hero />
        <BuscaGpu />
      </div>

      <section aria-labelledby="confianca" className="mx-auto mt-14 w-full max-w-loja px-4 md:px-6 lg:mt-20">
        <h2 id="confianca" className="text-h2">Compre usado com mais informação</h2>
        <ul className="mt-6 grid gap-5 border-y border-border py-6 sm:grid-cols-3 sm:gap-8">
          {DIFERENCIAIS.map(([titulo, texto]) => (
            <li key={titulo} className="flex flex-col gap-1">
              <h3 className="font-semibold">{titulo}</h3>
              <p className="text-sm leading-relaxed text-tinta-suave">{texto}</p>
            </li>
          ))}
        </ul>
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
