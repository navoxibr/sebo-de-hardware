import { Skeleton } from "@/components/ui/skeleton";

export default function CarregandoPerfilVendedor() {
  return (
    <main aria-busy="true" aria-label="Carregando perfil do vendedor" className="mx-auto w-full max-w-[1320px] px-4 py-6 md:px-6 md:py-8">
      <p role="status" className="sr-only">Carregando perfil do vendedor</p>
      <Skeleton className="mb-6 h-4 w-40" />
      <div className="flex items-center gap-5 border-b border-border pb-6">
        <Skeleton className="size-20 rounded-full" />
        <div className="grid gap-2">
          <Skeleton className="h-8 w-64 max-w-[70vw]" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-52 max-w-[70vw]" />
        </div>
      </div>
      <Skeleton className="mt-5 h-24 w-full" />
      <Skeleton className="mt-9 h-8 w-48" />
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, indice) => <Skeleton key={indice} className="aspect-[4/5]" />)}
      </div>
    </main>
  );
}
