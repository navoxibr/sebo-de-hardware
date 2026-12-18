import { Skeleton } from "@/components/ui/skeleton";

/** Estado de carregamento padrão da loja: texto + formas reais do conteúdo. */
export default function Carregando() {
  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-8 px-4 py-8 md:px-6" role="status" aria-live="polite">
      <p className="text-lg font-semibold">Carregando…</p>
      <Skeleton className="h-40 w-full rounded-bloco" />
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i}>
            <Skeleton className="aspect-[3/4] w-full rounded-xl" />
          </li>
        ))}
      </ul>
    </div>
  );
}
