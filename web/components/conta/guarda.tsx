"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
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
  const menuRef = useRef<HTMLUListElement>(null);
  const caminho = usePathname();
  const carregado = useConta((s) => s.carregado);
  const modoVendedor = useConta((s) => s.usuario?.modoVendedor === true);
  const carregar = useConta((s) => s.carregar);
  const menu = modoVendedor
    ? [
        ...MENU.slice(0, 1),
        ["/conta/anuncios", "Meus anúncios"] as const,
        ["/conta/vendas", "Minhas vendas"] as const,
        ["/conta/carteira", "Carteira"] as const,
        ...MENU.slice(1, 4),
        ["/conta/verificacao", "Verificação"] as const,
        ...MENU.slice(4),
      ]
    : MENU;

  useEffect(() => {
    if (!carregado) void carregar();
  }, [carregado, carregar]);

  useEffect(() => {
    const menu = menuRef.current;
    const atual = menu?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!menu || !atual) return;

    const caixaMenu = menu.getBoundingClientRect();
    const caixaAtual = atual.getBoundingClientRect();
    if (caixaAtual.left < caixaMenu.left) {
      menu.scrollLeft -= caixaMenu.left - caixaAtual.left;
    } else if (caixaAtual.right > caixaMenu.right) {
      menu.scrollLeft += caixaAtual.right - caixaMenu.right;
    }
  }, [caminho, modoVendedor]);

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-12">
      <nav aria-label="Conta">
        <ul ref={menuRef} className="flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-col md:overflow-visible">
          {menu.map(([href, rotulo]) => {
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
