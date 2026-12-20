"use client";

import { Maximize2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { ICONE_CATEGORIA } from "./card-produto";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { CategoriaSlug } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Galeria da peça. Sem fotos reais ainda: mostra o ícone da categoria.
 * Quando `imagens` tiver URLs, trocar o miolo por next/image com width e height.
 */
export function Galeria({ categoria, nome, imagens = [], imagensAlt = [], fotosIlustrativas = true }: { categoria: CategoriaSlug; nome: string; imagens?: string[]; imagensAlt?: string[]; fotosIlustrativas?: boolean }) {
  const total = Math.max(imagens.length, 1);
  const [atual, setAtual] = useState(0);
  const [aberto, setAberto] = useState(false);
  const Icone = ICONE_CATEGORIA[categoria];

  return (
    <div className="flex flex-col-reverse gap-3 self-start md:flex-row">
      <ul className="flex gap-2 md:flex-col">
        {Array.from({ length: total }, (_, i) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => setAtual(i)}
              aria-label={`Ver foto ${i + 1} de ${total}`}
              aria-current={i === atual}
              className={cn(
                "grid size-16 place-items-center overflow-hidden rounded-lg border bg-creme-escuro transition-colors duration-(--dur-rapida)",
                i === atual ? "border-2 border-petroleo" : "border-border hover:border-petroleo/50",
              )}
            >
              {imagens[i] ? (
                <Image src={imagens[i]} alt="" width={64} height={64} unoptimized={imagens[i]?.startsWith("blob:") ?? false} className="size-full rounded-[inherit] object-cover" />
              ) : (
                <Icone aria-hidden strokeWidth={1.25} className="size-7 text-petroleo/70" />
              )}
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label={`Foto ilustrativa. Ampliar foto ${atual + 1} de ${nome}`}
        className="group relative grid aspect-[4/3] min-w-0 flex-1 place-items-center rounded-bloco bg-creme-escuro md:aspect-square lg:aspect-[4/3]"
      >
        {imagens[atual] ? (
          <Image src={imagens[atual]} alt={imagensAlt[atual] || `${nome}, foto ${atual + 1}`} fill priority unoptimized={imagens[atual]?.startsWith("blob:") ?? false} sizes="(min-width: 1024px) 50vw, 100vw" className="rounded-bloco object-cover" />
        ) : (
          <Icone aria-hidden strokeWidth={1} className="size-32 text-petroleo/60" />
        )}
        <span className="absolute bottom-3 left-3 rounded-md bg-papel/90 px-2 py-1 text-xs text-tinta-suave">{fotosIlustrativas ? "Foto ilustrativa" : "Foto da peça"}</span>
        <span aria-hidden className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-papel transition-transform duration-(--dur-rapida) ease-saida group-active:scale-95">
          <Maximize2 className="size-4" />
        </span>
      </button>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-3xl">
          <DialogTitle className="sr-only">{nome}, foto {atual + 1} de {total}</DialogTitle>
          <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-xl bg-creme-escuro">
            {imagens[atual] ? (
              <Image src={imagens[atual]} alt={imagensAlt[atual] || `${nome}, foto ${atual + 1}`} fill unoptimized={imagens[atual]?.startsWith("blob:") ?? false} sizes="768px" className="object-cover" />
            ) : (
              <Icone aria-hidden strokeWidth={1} className="size-40 text-petroleo/60" />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
