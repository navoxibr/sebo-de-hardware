"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AvaliacaoPublicaItem } from "@/components/vendedor/avaliacao-publica";
import type { PaginaAvaliacoes } from "@/lib/api/vendedor-publico";

function paginaHref(handle: string, aba: "vendedor" | "comprador", pagina: number) {
  return `/vendedor/${encodeURIComponent(handle)}?aba=${aba}&pagina=${pagina}#avaliacoes`;
}

function Paginador({ handle, aba, dados }: { handle: string; aba: "vendedor" | "comprador"; dados: PaginaAvaliacoes }) {
  if (dados.estado !== "disponivel" || dados.totalPaginas <= 1) return null;
  const inicio = Math.max(1, Math.min(dados.pagina - 2, dados.totalPaginas - 4));
  const fim = Math.min(dados.totalPaginas, inicio + 4);
  const paginas = Array.from({ length: fim - inicio + 1 }, (_, indice) => inicio + indice);
  const base = (dados.pagina - 1) * 5;
  const exibidos = Math.min(dados.total ?? 0, base + dados.itens.length);

  return (
    <div className="mt-4 flex flex-col items-center gap-2">
      <p className="text-xs text-tinta-suave">Mostrando {base + 1}–{exibidos} de {dados.total} avaliações</p>
      <Pagination>
        <PaginationContent className="flex-wrap">
          <PaginationItem>
            {dados.pagina > 1 ? (
              <PaginationPrevious href={paginaHref(handle, aba, dados.pagina - 1)} />
            ) : (
              <span aria-disabled="true" className="inline-flex h-9 items-center px-3 text-sm text-tinta-suave/60">Anterior</span>
            )}
          </PaginationItem>
          {paginas.map((pagina) => (
            <PaginationItem key={pagina}>
              <PaginationLink href={paginaHref(handle, aba, pagina)} isActive={pagina === dados.pagina} aria-label={`Página ${pagina}`}>
                {pagina}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            {dados.pagina < dados.totalPaginas ? (
              <PaginationNext href={paginaHref(handle, aba, dados.pagina + 1)} />
            ) : (
              <span aria-disabled="true" className="inline-flex h-9 items-center px-3 text-sm text-tinta-suave/60">Próxima</span>
            )}
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}

function ConteudoAvaliacoes({ handle, aba, dados }: { handle: string; aba: "vendedor" | "comprador"; dados: PaginaAvaliacoes }) {
  if (dados.estado === "indisponivel") {
    return <p className="py-5 text-sm leading-relaxed text-tinta-suave">As avaliações como comprador ainda não estão disponíveis na API.</p>;
  }
  if (dados.total === 0) {
    return <p className="py-5 text-sm text-tinta-suave">Ainda sem avaliações</p>;
  }

  return (
    <>
      <div>
        {dados.itens.map((avaliacao) => <AvaliacaoPublicaItem key={avaliacao.id} avaliacao={avaliacao} />)}
      </div>
      <Paginador handle={handle} aba={aba} dados={dados} />
    </>
  );
}

export function AvaliacoesPublicas({
  handle,
  abaInicial,
  vendedor,
  comprador,
}: {
  handle: string;
  abaInicial: "vendedor" | "comprador";
  vendedor: PaginaAvaliacoes;
  comprador: PaginaAvaliacoes;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const abaDaUrl = searchParams.get("aba");
  const aba = abaDaUrl === "comprador" || abaDaUrl === "vendedor" ? abaDaUrl : abaInicial;

  function trocarAba(valor: string) {
    if (valor !== "vendedor" && valor !== "comprador") return;
    router.replace(`${pathname}?aba=${valor}&pagina=1#avaliacoes`, { scroll: false });
  }

  return (
    <section id="avaliacoes" aria-labelledby="avaliacoes-titulo" className="scroll-mt-6">
      <h2 id="avaliacoes-titulo" className="text-h2">Avaliações</h2>
      <Tabs value={aba} onValueChange={trocarAba} className="mt-4 gap-4">
        <TabsList variant="line" aria-label="Reputação por tipo de compra" className="w-full justify-start gap-4 border-b border-border">
          <TabsTrigger value="vendedor" className="min-h-10 px-2">Como vendedor{vendedor.total !== null ? ` (${vendedor.total})` : ""}</TabsTrigger>
          <TabsTrigger value="comprador" className="min-h-10 px-2">Como comprador{comprador.total !== null ? ` (${comprador.total})` : ""}</TabsTrigger>
        </TabsList>
        <TabsContent value="vendedor" className="min-h-20">
          <ConteudoAvaliacoes handle={handle} aba="vendedor" dados={vendedor} />
        </TabsContent>
        <TabsContent value="comprador" className="min-h-20">
          <ConteudoAvaliacoes handle={handle} aba="comprador" dados={comprador} />
        </TabsContent>
      </Tabs>
    </section>
  );
}
