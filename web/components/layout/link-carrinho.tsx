"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useLoja } from "@/lib/carrinho";

export function LinkCarrinho({ className }: { className?: string }) {
  const n = useLoja((s) => s.itens.length);
  const abrirMini = useLoja((s) => s.abrirMini);
  return (
    <Link
      href="/carrinho"
      aria-label={`Carrinho, ${n} ${n === 1 ? "item" : "itens"}`}
      className={`${className ?? ""} relative`}
      onClick={(e) => {
        // clique simples abre o painel; Ctrl/Cmd/botão do meio seguem para a página
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        abrirMini(true);
      }}
    >
      <ShoppingCart aria-hidden className="size-5" />
      {n > 0 ? (
        <span aria-hidden className="absolute top-0 right-0 grid size-5 place-items-center rounded-full bg-cobre text-xs font-bold text-foreground">
          {n}
        </span>
      ) : null}
    </Link>
  );
}
