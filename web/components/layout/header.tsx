import Link from "next/link";
import { BadgeCheck, Heart, Percent, ShieldCheck } from "lucide-react";
import { LinkConta } from "./link-conta";
import { LinkCarrinho } from "./link-carrinho";
import { BuscaTopo } from "./busca-topo";
import { HeaderScroll } from "./header-scroll";
import { MegaMenu } from "./mega-menu";
import { Logo } from "@/components/marca/logo";
import { ICONE_CATEGORIA } from "@/components/produto/card-produto";
import { api } from "@/lib/api";
import { CATEGORIAS } from "@/lib/config";

const MAIS_PROCURADOS = ["RTX 3060", "Ryzen 5 5600", "SSD NVMe 1TB", "Memória DDR4 16GB", "Fonte 650W"];

const linkIcone =
  "grid size-10 place-items-center rounded-md transition-colors duration-(--dur-rapida) hover:bg-creme-escuro";

export async function Header() {
  const [{ marcas }, regras] = await Promise.all([
    api.listar({ apenasDisponiveis: true, porPagina: 1 }),
    api.regras(),
  ]);

  return (
    <>
      <aside aria-label="Informações da loja" className="bg-banner text-sm font-medium text-foreground">
        <ul className="mx-auto flex max-w-loja items-center justify-center gap-x-8 gap-y-1 px-4 py-2 md:px-6">
          <li className="flex items-center gap-2">
            <Percent aria-hidden className="size-4" />
            {regras.descontoPix > 0 ? `${Math.round(regras.descontoPix * 100)}% off no Pix` : "Pague com Pix"}
          </li>
          <li className="flex items-center gap-2">
            <ShieldCheck aria-hidden className="size-4" />
            <Link href="/compra-protegida">Compra protegida</Link>
          </li>
          <li className="hidden items-center gap-2 sm:flex">
            <BadgeCheck aria-hidden className="size-4" />
            Testes informados pelo vendedor
          </li>
        </ul>
      </aside>
      <HeaderScroll>
        <div className="mx-auto flex max-w-loja flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 md:px-6">
          <Logo />
          <MegaMenu marcas={marcas.slice(0, 8).map((m) => m.valor)} maisProcurados={MAIS_PROCURADOS} />
          <BuscaTopo />
          <nav aria-label="Principal" className="ml-auto flex items-center gap-1 text-sm font-semibold">
            <Link href="/ofertas" className="hidden rounded-md px-3 py-2 transition-colors duration-(--dur-rapida) hover:bg-creme-escuro lg:block">
              Ofertas
            </Link>
            <Link href="/como-testamos" className="hidden rounded-md px-3 py-2 transition-colors duration-(--dur-rapida) hover:bg-creme-escuro xl:block">
              Testes informados pelo vendedor
            </Link>
            <Link href="/conta/salvos" aria-label="Salvos" className={linkIcone}>
              <Heart aria-hidden className="size-5" />
            </Link>
            <LinkCarrinho className={linkIcone} />
            <LinkConta />
          </nav>
        </div>
        {/* Chips de categoria: recolhem ao rolar */}
        <div className="grid grid-rows-[1fr] transition-[grid-template-rows] duration-(--dur-base) ease-saida group-data-compacto/header:grid-rows-[0fr]">
          <nav aria-label="Categorias" className="overflow-hidden">
            <ul className="mx-auto flex max-w-loja gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] md:px-6">
              {CATEGORIAS.map((c) => {
                const Icone = ICONE_CATEGORIA[c.slug];
                return (
                  <li key={c.slug} className="shrink-0">
                    <Link
                      href={`/c/${c.slug}`}
                      className="inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors duration-(--dur-rapida) hover:bg-creme-escuro"
                    >
                      <Icone aria-hidden className="size-4" />
                      {c.nome}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </HeaderScroll>
    </>
  );
}
