"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";

export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="conteudo" className="mx-auto flex min-h-dvh w-full max-w-loja flex-col items-start justify-center gap-6 px-4 py-16 md:px-6">
      <h1 className="text-h1">Não deu para carregar a página.</h1>
      <p className="max-w-[56ch] text-lg">
        Algo falhou do nosso lado. Tente de novo; se continuar, volte para o início e procure a peça por lá.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={reset}>Tentar de novo</Button>
        <Link href="/" className={buttonVariants({ size: "lg", variant: "outline" })}>Ir para o início</Link>
      </div>
    </main>
  );
}
