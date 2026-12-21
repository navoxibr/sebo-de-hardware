"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useConta } from "@/lib/conta-cliente";
import { cn } from "@/lib/utils";

const MENU_COMPRAR = [
  ["/conta/pedidos", "Pedidos"],
  ["/conta/mensagens", "Mensagens"],
  ["/conta/salvos", "Salvos"],
  ["/conta/alertas", "Alertas de peça"],
  ["/conta/enderecos", "Endereços"],
  ["/conta/dados", "Dados e login"],
  ["/conta/privacidade", "Privacidade"],
] as const;

const MENU_VENDER = [
  ["/conta/anuncios", "Meus anúncios"],
  ["/conta/vendas", "Minhas vendas"],
  ["/conta/carteira", "Carteira"],
  ["/conta/verificacao", "Verificação"],
] as const;

/** Moldura da conta: exige login e mostra o menu lateral (lista rolável no mobile). */
export function GuardaConta({ children }: { children: ReactNode }) {
  const menuRef = useRef<HTMLDivElement>(null);
  const caminho = usePathname();
  const carregado = useConta((s) => s.carregado);
  const modoVendedor = useConta((s) => s.usuario?.modoVendedor === true);
  const carregar = useConta((s) => s.carregar);
  const secoes = [
    { nome: "Comprar", itens: MENU_COMPRAR },
    ...(modoVendedor ? [{ nome: "Vender", itens: MENU_VENDER }] : []),
  ];


  useEffect(() => {
    if (!carregado) void carregar();
  }, [carregado, carregar]);

  useEffect(() => {
    const revelarAtual = () => {
      const trilha = menuRef.current;
      const atual = trilha?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!trilha || !atual) return;

      const caixaMenu = trilha.getBoundingClientRect();
      const caixaAtual = atual.getBoundingClientRect();
      if (caixaAtual.left < caixaMenu.left) {
        trilha.scrollLeft -= caixaMenu.left - caixaAtual.left + 1;
      } else if (caixaAtual.right > caixaMenu.right) {
        trilha.scrollLeft += caixaAtual.right - caixaMenu.right + 1;
      }
    };
    revelarAtual();
    window.addEventListener("resize", revelarAtual);
    return () => window.removeEventListener("resize", revelarAtual);
  }, [caminho, modoVendedor]);

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-12">
      <nav aria-label="Navegação da conta" className="min-w-0 overflow-hidden md:overflow-visible">
        <div ref={menuRef} className="flex gap-5 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-col md:overflow-visible">
          {secoes.map((secao) => {
            const ativa = secao.itens.some(([href]) => caminho === href || caminho.startsWith(`${href}/`));
            return (
            <div key={secao.nome} role="group" aria-label={secao.nome} className="shrink-0">
              <p className={cn("mb-1 px-1 text-xs font-semibold text-tinta-suave", ativa && "sticky left-0 z-10 w-fit bg-papel")}>{secao.nome}</p>
              <ul className="flex items-center gap-1 md:flex-col md:items-stretch">
                {secao.itens.map(([href, rotulo]) => {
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
            </div>
          );})}
        </div>
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
