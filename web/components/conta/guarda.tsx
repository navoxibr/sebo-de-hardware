"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { useHidratado } from "@/hooks/use-hidratado";
import { useLoja } from "@/lib/carrinho";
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
  const hidratado = useHidratado();
  const usuario = useLoja((s) => s.usuario);

  if (!hidratado) return <p role="status">Carregando…</p>;

  if (!usuario) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">Entre para ver sua conta.</h2>
        <p className="max-w-[56ch]">Seus pedidos, salvos e endereços ficam aqui depois que você entra.</p>
        <Link href={`/entrar?volta=${encodeURIComponent(caminho)}`} className={buttonVariants({ size: "lg" })}>
          Entrar
        </Link>
      </div>
    );
  }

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
