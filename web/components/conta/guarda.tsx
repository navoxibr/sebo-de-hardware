"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useConta } from "@/lib/conta-cliente";
import { cn } from "@/lib/utils";

const MENU = [
  ["/conta/pedidos", "Pedidos"],
  ["/conta/mensagens", "Mensagens"],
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
      ...MENU.slice(0, 4),
      ["/conta/vendas", "Minhas vendas"] as const,
      ["/conta/carteira", "Carteira"] as const,
      ["/conta/verificacao", "Verificação"] as const,
      ["/conta/anuncios", "Meus anúncios"] as const,
      ...MENU.slice(4),
    ]
    : MENU;

  useEffect(() => {
    if (!carregado) void carregar();
  }, [carregado, carregar]);

  useEffect(() => {
    const elementoMenu = menuRef.current;
    if (!elementoMenu) return;

    const revelarAtual = () => {
      const atual = elementoMenu.querySelector<HTMLElement>('[aria-current="page"]');
      if (!atual) return;

      const caixaMenu = elementoMenu.getBoundingClientRect();
      const caixaAtual = atual.getBoundingClientRect();
      if (caixaAtual.left < caixaMenu.left) {
        elementoMenu.scrollLeft -= Math.ceil(caixaMenu.left - caixaAtual.left);
      } else if (caixaAtual.right > caixaMenu.right) {
        elementoMenu.scrollLeft += Math.ceil(caixaAtual.right - caixaMenu.right);
      }
    };

    revelarAtual();
    const observador = new ResizeObserver(revelarAtual);
    observador.observe(elementoMenu);
    return () => observador.disconnect();
  }, [caminho, modoVendedor]);

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-12">
      <nav aria-label="Conta" className="min-w-0">
        <ul ref={menuRef} className="flex w-full min-w-0 gap-1 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-col md:overflow-visible">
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
