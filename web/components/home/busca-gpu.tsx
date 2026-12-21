import Link from "next/link";
import { BuscaTopo } from "@/components/layout/busca-topo";
import { api } from "@/lib/api";

export async function BuscaGpu() {
  const { itens } = await api.listar({ categoria: "placas-de-video", apenasDisponiveis: true, porPagina: 240 });
  const modelos = [...new Set(itens.map((produto) => produto.modelo))].slice(0, 6);

  return (
    <section aria-labelledby="busca-gpu" className="mt-8 border-y border-border py-6 md:py-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-8">
        <div className="max-w-xl">
          <h2 id="busca-gpu" className="text-xl font-semibold">Encontre sua próxima GPU</h2>
          <p className="mt-1 text-sm text-tinta-suave">Busque pelo modelo ou escolha entre as placas disponíveis.</p>
        </div>
        <div className="w-full md:max-w-xl">
          <BuscaTopo contexto="gpu" />
        </div>
      </div>
      {modelos.length > 0 ? (
        <nav aria-label="Modelos de placas de vídeo disponíveis" className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-2">
          <span className="mr-1 text-sm text-tinta-suave">Em estoque:</span>
          {modelos.map((modelo) => {
            const query = new URLSearchParams({ spec_Modelo: modelo });
            return (
              <Link
                key={modelo}
                href={`/c/placas-de-video?${query.toString()}`}
                className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-sm font-medium transition-colors duration-(--dur-rapida) hover:border-petroleo/50 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo"
              >
                {modelo}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </section>
  );
}
