import type { Metadata } from "next";
import Link from "next/link";
import { PaginaTexto } from "@/components/layout/pagina-texto";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Venda sua peça" };

export default function Vender() {
  return (
    <PaginaTexto titulo="Venda sua peça usada">
      <p>Estamos preparando a compra de peças usadas. Em breve você poderá descrever o que tem e receber uma cotação.</p>
      <Link href="/busca?ordenar=recentes" className={buttonVariants({ size: "lg", className: "self-start" })}>
        Ver o que chegou
      </Link>
    </PaginaTexto>
  );
}
