"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { useConta } from "@/lib/conta-cliente";
import { cn } from "@/lib/utils";

const MENU = [
  ["/conta/pedidos", "Pedidos"],
  ["/conta/salvos", "Salvos"],
  ["/conta/alertas", "Alertas de peça"],
  ["/conta/enderecos", "Endereços"],
  ["/conta/dados", "Dados e login"],
  ["/conta/privacidade", "Privacidade"],
] as const;

/** Moldura da conta: exige login e mostra o menu lateral (lista rolável no mobile). */
export function GuardaConta({ children }: { children: ReactNode }) {
  const caminho = usePathname();
  const carregado = useConta((s) => s.carregado);
  const carregar = useConta((s) => s.carregar);

  useEffect(() => {
    if (!carregado) void carregar();
  }, [carregado, carregar]);

  return (
    <div className="grid gap-8 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-12">
      <nav aria-label="Conta">
        <ul className="flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-col md:overflow-visible">
          {MENU.map(([href, rotulo]) => {
            const ativo = caminho === href || caminho.startsWith(`${href}/`);
            return (
              <li key={href} className="shrink-0">
                <Link
                  href={href}
                  aria-current={ativo ? "page" : undefined}
                  className={cn(
                    "block rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-(--dur-rapida) md:rounded-xl",
                    ativo ? "bg-petroleo text-papel" : "hover:bg-creme-escuro",
                  )}
                >
                  {rotulo}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
