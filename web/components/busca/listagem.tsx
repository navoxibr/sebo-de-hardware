import Link from "next/link";
import { BarraFiltros } from "./barra-filtros";
import { CardProduto } from "@/components/produto/card-produto";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { POR_PAGINA } from "@/lib/config";
import { contarAtivos, lerFiltros, montarQuery, type ParamsBrutos } from "@/lib/filtros";
import type { CategoriaSlug } from "@/lib/types";

interface Props {
  caminho: string;
  categoria?: CategoriaSlug;
  searchParams: Promise<ParamsBrutos>;
}

/** Barra de filtros + grade + "carregar mais". Lê a URL aqui para o resto da página ficar estático. */
export async function Listagem({ caminho, categoria, searchParams }: Props) {
  const filtros = lerFiltros(await searchParams, categoria);
  const r = await api.listar(filtros);
  const restantes = r.total - r.itens.length;

  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
      <aside aria-label="Filtros" className="hidden lg:block">
        <BarraFiltros filtros={filtros} facetas={r} parte="lateral" />
      </aside>

      <div className="flex min-w-0 flex-col gap-6">
        <BarraFiltros filtros={filtros} facetas={r} />

        {r.itens.length === 0 ? (
          <SemResultados caminho={caminho} temFiltros={contarAtivos(filtros) > 0 || !!filtros.busca} busca={filtros.busca} />
        ) : (
          <>
            <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {r.itens.map((p, i) => (
                <li key={p.id}>
                  <CardProduto produto={p} titulo="h2" prioridade={i < 4} className="h-full" />
                </li>
              ))}
            </ul>
            <div className="flex flex-col items-center gap-3 py-4">
              <p className="text-sm tabular-nums text-tinta-suave">
                Mostrando {r.itens.length} de {r.total}
              </p>
              {restantes > 0 ? (
                <Link
                  scroll={false}
                  href={`${caminho}?${montarQuery({ ...filtros, porPagina: r.itens.length + POR_PAGINA })}`}
                  className={buttonVariants({ size: "lg", variant: "outline" })}
                >
                  Carregar mais {Math.min(restantes, POR_PAGINA)} peças
                </Link>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function SemResultados({ caminho, temFiltros, busca }: { caminho: string; temFiltros: boolean; busca?: string }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
      <h2 className="text-h2">Nenhuma peça por aqui.</h2>
      <p className="max-w-[56ch]">
        {busca
          ? `Não achamos nada para “${busca}” com esses filtros. Confira a grafia, busque pelo modelo ou tire algum filtro.`
          : "Nenhuma peça combina com esses filtros. Tire algum deles para ver mais resultados."}
      </p>
      <div className="flex flex-wrap gap-3">
        {temFiltros ? (
          <Link href={caminho} className={buttonVariants()}>Limpar filtros</Link>
        ) : null}
        <Link href="/categorias" className={buttonVariants({ variant: "outline" })}>Ver categorias</Link>
      </div>
    </div>
  );
}

/** Forma real da listagem enquanto carrega: barra + 8 cards. */
export function ListagemSkeleton() {
  return (
    <div className="flex flex-col gap-8" role="status" aria-live="polite">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-5 w-24" />
        <div className="flex gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-8 w-28 rounded-full" />
          ))}
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i}>
            <Skeleton className="aspect-[3/4] w-full rounded-xl" />
          </li>
        ))}
      </ul>
      <p className="sr-only">Carregando…</p>
    </div>
  );
}
