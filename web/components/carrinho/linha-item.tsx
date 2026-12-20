"use client";

import Image from "next/image";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { ICONE_CATEGORIA } from "@/components/produto/card-produto";
import { SeloCondicao } from "@/components/marca/selo-condicao";
import { Button } from "@/components/ui/button";
import { removerCarrinhoCliente } from "@/lib/carrinho-cliente";
import { toast } from "sonner";
import { formatarPreco } from "@/lib/format";
import { produtoEstaDisponivel, type Produto } from "@/lib/types";

export function LinhaItem({ produto, compacto = false }: { produto: Produto; compacto?: boolean }) {
  const Icone = ICONE_CATEGORIA[produto.categoria];
  const indisponivel = !produtoEstaDisponivel(produto.status);
  const reservado = produto.status === "reservado";

  return (
    <li className="flex gap-3 py-4">
      <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-creme-escuro">
        {produto.imagens[0] ? (
          <Image src={produto.imagens[0]} alt="" fill sizes="64px" className="object-cover" />
        ) : (
          <Icone aria-hidden strokeWidth={1.25} className="size-7 text-petroleo/70" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-tinta-suave">{produto.marca}</p>
        <p className="leading-snug font-semibold">
          <Link href={`/p/${produto.slug}`} className="hover:underline">
            {produto.modelo}
          </Link>
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <SeloCondicao condicao={produto.condicao} />
          {indisponivel ? (
            <span className="inline-flex h-6 items-center rounded-full bg-foreground px-2.5 text-xs font-semibold text-background">
              {reservado ? "Reservada" : "Vendida"}
            </span>
          ) : null}
        </div>
        {indisponivel ? (
          <p className="mt-2 text-sm text-destructive">
            {reservado ? "Essa peça está reservada" : "Essa peça foi vendida"} e não entra no total. Remova para continuar.
          </p>
        ) : null}
        {compacto ? null : (
          <Button variant="ghost" size="sm" className="mt-1 -ml-3" onClick={() => void removerCarrinhoCliente(produto.slug).catch((erro: unknown) => toast.error(erro instanceof Error ? erro.message : "Não foi possível remover a peça."))}>
            <Trash2 aria-hidden /> Remover
          </Button>
        )}
      </div>
      <div className="flex flex-col items-end gap-1">
        <p className={`font-display text-xl leading-none font-extrabold tabular-nums ${indisponivel ? "text-tinta-suave line-through" : ""}`}>
          {formatarPreco(produto.precoPix)}
        </p>
        <p className="text-xs">no Pix</p>
        {compacto ? (
          <Button variant="ghost" size="icon-sm" aria-label={`Remover ${produto.marca} ${produto.modelo}`} onClick={() => void removerCarrinhoCliente(produto.slug).catch((erro: unknown) => toast.error(erro instanceof Error ? erro.message : "Não foi possível remover a peça."))}>
            <Trash2 aria-hidden />
          </Button>
        ) : null}
      </div>
    </li>
  );
}
