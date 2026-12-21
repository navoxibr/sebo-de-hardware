"use client";

import Link from "next/link";
import { useEffect } from "react";
import { User } from "lucide-react";
import { useConta } from "@/lib/conta-cliente";

export function LinkConta() {
  const usuario = useConta((s) => s.usuario);
  const sessaoVerificada = useConta((s) => s.sessaoVerificada);
  const verificarSessao = useConta((s) => s.verificarSessao);
  useEffect(() => {
    if (!sessaoVerificada) void verificarSessao();
  }, [sessaoVerificada, verificarSessao]);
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
