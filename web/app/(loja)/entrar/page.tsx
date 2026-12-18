import type { Metadata } from "next";
import { Suspense } from "react";
import { Entrar } from "@/components/conta/entrar";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

export default function PaginaEntrar() {
  return (
    <div className="mx-auto flex w-full max-w-loja flex-col items-start gap-6 px-4 py-10 md:px-6 md:py-16">
      <h1 className="text-h1">Entrar</h1>
      <Suspense fallback={<p role="status">Carregando…</p>}>
        <Entrar />
      </Suspense>
    </div>
  );
}
