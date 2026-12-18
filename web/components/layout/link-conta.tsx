"use client";

import Link from "next/link";
import { User } from "lucide-react";
import { useLoja } from "@/lib/carrinho";

export function LinkConta() {
  const usuario = useLoja((s) => s.usuario);
  return (
    <Link
      href={usuario ? "/conta/pedidos" : "/entrar"}
      className="hidden items-center gap-2 rounded-full px-4 py-2 transition-colors duration-(--dur-rapida) hover:bg-creme-escuro sm:flex"
    >
      <User aria-hidden className="size-5" />
      {usuario ? "Minha conta" : "Entrar"}
    </Link>
  );
}
