import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioAnuncio } from "@/components/vender/formulario-anuncio";

export const metadata: Metadata = { title: "Anuncie sua peça" };

export default function Anunciar() {
  return (
    <Suspense fallback={<p role="status" className="mx-auto max-w-loja px-4 py-12 text-sm text-tinta-suave">Carregando formulário…</p>}>
      <FormularioAnuncio />
    </Suspense>
  );
}
