"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SeloCondicao } from "@/components/marca/selo-condicao";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CONDICOES } from "@/lib/config";
import { formatarPreco } from "@/lib/format";
import type { Condicao, ModeloHardware, Produto } from "@/lib/types";

type FiltroCondicao = Condicao | "todas";
type OrdenacaoPreco = "menor-preco" | "maior-preco";

const CONDICOES_ORDEM: Condicao[] = ["impecavel", "muito-bom", "bom", "com-marcas"];

export function ListaAnuncios({ anuncios, slug, origem }: { anuncios: Produto[]; slug: string; origem: ModeloHardware["origem"] }) {
  const [condicao, setCondicao] = useState<FiltroCondicao>("todas");
  const [ordenacao, setOrdenacao] = useState<OrdenacaoPreco>("menor-preco");
  const visiveis = useMemo(() => anuncios
    .filter((anuncio) => condicao === "todas" || anuncio.condicao === condicao)
    .sort((a, b) => ordenacao === "menor-preco"
      ? a.precoPix - b.precoPix
      : b.precoPix - a.precoPix), [anuncios, condicao, ordenacao]);

  return (
    <section aria-labelledby="ofertas-modelo" className="flex flex-col gap-5">
      <div>
        <h2 id="ofertas-modelo" className="text-h2">Anúncios ativos</h2>
        <p className="mt-1 max-w-[65ch] text-sm text-tinta-suave">Peças deste modelo, anunciadas por unidade e com a condição informada em cada anúncio.</p>
        {origem === "demonstracao" ? <p className="mt-2 text-sm text-tinta-suave">Anúncios de demonstração. As peças e os preços não estão à venda.</p> : null}
      </div>

      {!anuncios.length ? (
        <div className="border-y border-border py-6">
          <p className="font-semibold">Nenhuma peça deste modelo está anunciada agora.</p>
          <p className="mt-1 text-sm text-tinta-suave">Volte mais tarde ou veja outros modelos da categoria.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-end sm:gap-5">
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="filtro-condicao-modelo" className="text-sm font-medium">Condição</label>
              <Select value={condicao} onValueChange={(valor) => setCondicao((valor ?? "todas") as FiltroCondicao)}>
                <SelectTrigger id="filtro-condicao-modelo" className="h-10 w-full min-w-48 sm:w-56">
                  <SelectValue placeholder="Todas as condições" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as condições</SelectItem>
                  {CONDICOES_ORDEM.map((valor) => (
                    <SelectItem key={valor} value={valor}>{CONDICOES[valor].nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="ordenacao-preco-modelo" className="text-sm font-medium">Ordenar por</label>
              <Select value={ordenacao} onValueChange={(valor) => setOrdenacao(valor === "maior-preco" ? "maior-preco" : "menor-preco")}>
                <SelectTrigger id="ordenacao-preco-modelo" className="h-10 w-full min-w-48 sm:w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="menor-preco">Menor preço</SelectItem>
                  <SelectItem value="maior-preco">Maior preço</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <p aria-live="polite" className="text-sm text-tinta-suave sm:ml-auto">
              {visiveis.length} {visiveis.length === 1 ? "anúncio" : "anúncios"} encontrados
            </p>
          </div>

          {visiveis.length ? (
            <ul className="divide-y divide-border">
              {visiveis.map((anuncio) => (
                <li key={anuncio.id}>
                  <article className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-x-3 gap-y-3 py-4 sm:grid-cols-[80px_minmax(0,1fr)_auto_auto] sm:gap-x-5">
                    <div className="relative aspect-square overflow-hidden rounded-md bg-papel">
                      {anuncio.imagens[0] ? (
                        <Image src={anuncio.imagens[0]} alt="" fill sizes="80px" className="object-cover" />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{anuncio.marca} {anuncio.modelo}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <SeloCondicao condicao={anuncio.condicao} />
                        {anuncio.seloAnuncio ? (
                          <Badge variant="outline" className="h-6 rounded-md">
                            {anuncio.seloAnuncio === "declarado" ? "Declarado" : "Documentado"}
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                    <p className="col-start-2 tabular-nums sm:col-auto">
                      <span className="font-semibold">{formatarPreco(anuncio.precoPix)}</span>
                      <span className="ml-1 text-sm text-tinta-suave">no Pix</span>
                    </p>
                    <Link
                      href={`/p/${slug}?oferta=${encodeURIComponent(anuncio.id)}`}
                      className="col-start-2 inline-flex min-h-11 items-center justify-center rounded-md border border-petroleo px-4 text-sm font-semibold text-petroleo transition-colors duration-(--dur-curta) hover:bg-petroleo hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo active:scale-[0.98] sm:col-auto"
                    >
                      Ver anúncio
                    </Link>
                  </article>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-y border-border py-5 text-sm text-tinta-suave">
              Nenhum anúncio ativo está disponível nessa condição. Escolha outra condição para ver as peças.
            </p>
          )}
        </>
      )}
    </section>
  );
}
