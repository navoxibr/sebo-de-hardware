"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { rotasPermitidasEquipe, type PapelEquipe } from "@/lib/equipe/permissoes";

export function NavegacaoEquipe({ papel }: { papel: PapelEquipe }) {
  const caminho = usePathname();
  const links = rotasPermitidasEquipe(papel);
  return (
    <nav aria-label="Navegação da equipe" className="grid grid-cols-2 gap-2 md:grid-cols-1">
      {links.map((item) => {
        const ativo = item.href === "/admin" ? caminho === item.href : caminho === item.href || caminho.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={ativo ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium transition-colors duration-(--dur-rapida) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo ${ativo ? "bg-petroleo text-papel" : "text-tinta hover:bg-superficie-alt"}`}
          >
            {item.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
