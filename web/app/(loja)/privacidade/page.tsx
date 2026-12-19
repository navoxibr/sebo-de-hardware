import type { Metadata } from "next";
import { PaginaTexto } from "@/components/layout/pagina-texto";

export const metadata: Metadata = {
  title: "Política de privacidade",
  robots: { index: false },
};

export default function Privacidade() {
  return (
    <PaginaTexto titulo="Política de privacidade">
      <p>
        O texto da Política de Privacidade está em revisão e será publicado aqui
        antes do lançamento da loja.
      </p>
    </PaginaTexto>
  );
}
