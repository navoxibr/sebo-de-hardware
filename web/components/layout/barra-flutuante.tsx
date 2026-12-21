"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";

/** Rotas em que outra ação fixa ou um formulário ocupa o espaço da busca. */
const ESCONDER_EM = ["/p/", "/carrinho", "/conta", "/vender"];
/** Rotas com barras fixas ou formulários de conta que precisam desse espaço. */

/** Atalho de busca flutuante, só no mobile, acima da nav inferior. */
export function BarraFlutuante() {
  const caminho = usePathname();
  // Na home o cabeçalho já tem busca e os controles do hero ficam na parte de baixo da tela.
  if (caminho === "/" || ESCONDER_EM.some((r) => caminho.startsWith(r))) return null;
  return (
    <aside aria-label="Atalho de busca" className="md:hidden">
    <Link
      href="/busca"
      className="fixed inset-x-4 bottom-[4.5rem] z-30 flex h-12 items-center gap-3 rounded-full border border-border bg-papel pr-1.5 pl-4 text-sm text-tinta-suave shadow-[0_6px_20px_-6px_rgb(21_42_49/0.35)] transition-transform duration-(--dur-rapida) ease-saida active:scale-[0.98]"
    >
      <Search aria-hidden className="size-4" />
      <span className="flex-1">Buscar peças, marcas ou modelos</span>
      <span aria-hidden className="grid size-9 place-items-center rounded-full bg-petroleo text-papel">
        <ArrowRight className="size-4" />
      </span>
    </Link>
    </aside>
  );
}
