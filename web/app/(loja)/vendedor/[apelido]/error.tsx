"use client";

import { Button } from "@/components/ui/button";

export default function ErroPerfilVendedor({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-12 md:px-6" aria-labelledby="erro-perfil-titulo">
      <div className="max-w-xl">
        <h1 id="erro-perfil-titulo" className="text-h1">Não foi possível carregar este perfil</h1>
        <p className="mt-3 text-base leading-relaxed text-tinta-suave">Confira sua conexão e tente carregar as informações novamente.</p>
        <Button type="button" className="mt-5" onClick={reset}>Tentar novamente</Button>
      </div>
    </div>
  );
}
