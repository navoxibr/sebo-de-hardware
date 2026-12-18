import Link from "next/link";
import { Heart, House, LayoutGrid, Search, User } from "lucide-react";

const ITENS = [
  { href: "/", rotulo: "Início", Icone: House },
  { href: "/c/placas-de-video", rotulo: "Categorias", Icone: LayoutGrid },
  { href: "/busca", rotulo: "Buscar", Icone: Search },
  { href: "/conta/salvos", rotulo: "Salvos", Icone: Heart },
  { href: "/conta", rotulo: "Conta", Icone: User },
];

/** Só no mobile. Fixa embaixo, respeitando a área segura do aparelho. */
export function NavInferior() {
  return (
    <nav
      aria-label="Atalhos"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-papel pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {ITENS.map(({ href, rotulo, Icone }) => (
          <li key={rotulo}>
            <Link href={href} className="flex flex-col items-center gap-0.5 py-2 text-xs font-medium">
              <Icone aria-hidden className="size-5 text-petroleo" />
              {rotulo}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
