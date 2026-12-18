import type { ReactNode } from "react";

/** Moldura das páginas de leitura: título grande e coluna de texto de até 70 caracteres. */
export function PaginaTexto({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-10 px-4 py-8 md:px-6 md:py-12">
      <h1 className="text-h1 max-w-[18ch]">{titulo}</h1>
      <div className="flex max-w-[70ch] flex-col gap-6 text-lg">{children}</div>
    </div>
  );
}
