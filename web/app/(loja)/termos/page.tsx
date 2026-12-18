import type { Metadata } from "next";
import { PaginaTexto } from "@/components/layout/pagina-texto";

export const metadata: Metadata = { title: "Termos de uso", robots: { index: false } };

export default function Termos() {
  return (
    <PaginaTexto titulo="Termos de uso">
      <p>O texto dos termos de uso está em revisão e será publicado aqui antes do lançamento da loja.</p>
    </PaginaTexto>
  );
}
