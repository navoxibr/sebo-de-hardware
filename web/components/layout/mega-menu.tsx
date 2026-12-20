"use client";

import Image from "next/image";
import Link from "next/link";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { ICONE_CATEGORIA } from "@/components/produto/card-produto";
import { CATEGORIAS } from "@/lib/config";
import { FOTOS_HERO } from "@/lib/fotos";

export interface DadosMegaMenu {
  marcas: string[];
  maisProcurados: string[];
}

/** Mega-menu do desktop: categorias, marcas em alta, mais procurados e um bloco em foco. */
export function MegaMenu({ marcas, maisProcurados }: DadosMegaMenu) {
  return (
    <NavigationMenu align="start" aria-label="Menu de categorias" className="hidden lg:flex">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger className="h-10 rounded-md px-3 text-sm font-semibold">
            Categorias
          </NavigationMenuTrigger>
          <NavigationMenuContent>
            <div className="grid w-[min(56rem,calc(100vw-3rem))] grid-cols-[1.2fr_1fr_1fr_1.1fr] gap-6 p-5">
              <div>
                <p className="mb-2 px-2 text-sm font-semibold text-tinta-suave">Peças</p>
                <ul>
                  {CATEGORIAS.map((c) => {
                    const Icone = ICONE_CATEGORIA[c.slug];
                    return (
                      <li key={c.slug}>
                        <NavigationMenuLink render={<Link href={`/c/${c.slug}`} />}>
                          <Icone aria-hidden className="text-petroleo" />
                          {c.nome}
                        </NavigationMenuLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div>
                <p className="mb-2 px-2 text-sm font-semibold text-tinta-suave">Marcas</p>
                <ul>
                  {marcas.map((m) => (
                    <li key={m}>
                      <NavigationMenuLink render={<Link href={`/busca?marca=${encodeURIComponent(m)}`} />}>
                        {m}
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 px-2 text-sm font-semibold text-tinta-suave">Mais procurados</p>
                <ul>
                  {maisProcurados.map((t) => (
                    <li key={t}>
                      <NavigationMenuLink render={<Link href={`/busca?q=${encodeURIComponent(t)}`} />}>
                        {t}
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/busca?ordenar=recentes"
                className="group relative flex min-h-48 flex-col justify-end overflow-hidden rounded-[10px] bg-foreground p-4 text-papel outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo"
              >
                <Image src={FOTOS_HERO[2]} alt="" fill sizes="240px" className="object-cover transition-transform duration-(--dur-lenta) ease-saida group-hover:scale-[1.03]" />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <span className="relative text-lg leading-tight font-semibold">Chegou essa semana</span>
                <span className="relative text-sm text-papel/90">Novas peças anunciadas por vendedores.</span>
              </Link>
            </div>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
