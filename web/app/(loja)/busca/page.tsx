import type { Metadata } from "next";
import { Suspense } from "react";
import { Listagem, ListagemSkeleton } from "@/components/busca/listagem";
import type { ParamsBrutos } from "@/lib/filtros";

export const metadata: Metadata = { title: "Busca", robots: { index: false } };

async function Titulo({ searchParams }: { searchParams: Promise<ParamsBrutos> }) {
  const p = await searchParams;
  const q = Array.isArray(p.q) ? p.q[0] : p.q;
  return <h1 className="text-h1">{q ? `Resultados para “${q.slice(0, 80)}”` : "Todas as peças"}</h1>;
}

export default function Busca({ searchParams }: PageProps<"/busca">) {
  const sp = searchParams as Promise<ParamsBrutos>;
  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-8 px-4 py-8 md:px-6">
      <Suspense fallback={<h1 className="text-h1">Buscando…</h1>}>
        <Titulo searchParams={sp} />
      </Suspense>
      <Suspense fallback={<ListagemSkeleton />}>
        <Listagem caminho="/busca" searchParams={sp} />
      </Suspense>
    </div>
  );
}
