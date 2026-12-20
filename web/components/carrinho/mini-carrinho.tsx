"use client";

import Link from "next/link";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { buttonVariants } from "@/components/ui/button";
import { LinhaItem } from "./linha-item";
import { useLoja } from "@/lib/carrinho";
import { formatarPreco } from "@/lib/format";
import { produtoEstaDisponivel } from "@/lib/types";

/** Painel lateral do carrinho. Abre ao adicionar uma peça ou ao clicar no ícone do cabeçalho. */
export function MiniCarrinho() {
  const aberto = useLoja((s) => s.miniAberto);
  const abrir = useLoja((s) => s.abrirMini);
  const slugs = useLoja((s) => s.itens);
  const produtos = useLoja((s) => s.produtosCarrinho);
  const subtotal = useLoja((s) => s.subtotalCarrinho);
  const carregado = useLoja((s) => s.carrinhoCarregado);
  const disponiveis = produtos.filter((p) => produtoEstaDisponivel(p.status));

  return (
    <Sheet open={aberto} onOpenChange={abrir}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl font-extrabold">Seu carrinho</SheetTitle>
          <SheetDescription>Peças únicas não ficam reservadas. Finalize para garantir a sua.</SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4">
          {!carregado ? (
            <p className="py-8" role="status">Carregando carrinho…</p>
          ) : slugs.length === 0 ? (
            <p className="py-8">Seu carrinho está vazio. Veja o que chegou essa semana e escolha uma peça.</p>
          ) : (
            <ul className="divide-y divide-border">
              {produtos.map((p) => (
                <LinhaItem key={p.slug} produto={p} compacto />
              ))}
            </ul>
          )}
        </div>

        <SheetFooter className="border-t border-border bg-background">
          {slugs.length > 0 ? (
            <>
              <p className="flex items-baseline justify-between">
                <span>Subtotal disponível</span>
                <span className="font-display text-2xl font-extrabold tabular-nums">{formatarPreco(subtotal)}</span>
              </p>
              <Link
                href="/checkout"
                onClick={() => abrir(false)}
                aria-disabled={disponiveis.length === 0}
                className={buttonVariants({ size: "lg" })}
              >
                Finalizar compra
              </Link>
              <Link href="/carrinho" onClick={() => abrir(false)} className={buttonVariants({ variant: "outline" })}>
                Ver carrinho
              </Link>
            </>
          ) : (
            <Link href="/busca?ordenar=recentes" onClick={() => abrir(false)} className={buttonVariants({ size: "lg" })}>
              Ver o que chegou
            </Link>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
