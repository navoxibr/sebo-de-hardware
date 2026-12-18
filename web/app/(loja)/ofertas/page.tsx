import type { Metadata } from "next";
import { Suspense } from "react";
import { Listagem, ListagemSkeleton } from "@/components/busca/listagem";
import type { ParamsBrutos } from "@/lib/filtros";

export const metadata: Metadata = { title: "Ofertas" };

export default function Ofertas({ searchParams }: PageProps<"/ofertas">) {
  // Ofertas = maiores economias contra a peça nova, a menos que a pessoa escolha outra ordem.
  const sp = (searchParams as Promise<ParamsBrutos>).then((p) => ({ ordenar: "maior-economia", disp: "1", ...p }));
  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-8 px-4 py-8 md:px-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-h1">Ofertas</h1>
        <p className="max-w-[60ch]">As peças com maior economia em relação ao preço da peça nova.</p>
      </div>
      <Suspense fallback={<ListagemSkeleton />}>
        <Listagem caminho="/ofertas" searchParams={sp} />
      </Suspense>
    </div>
  );
}
