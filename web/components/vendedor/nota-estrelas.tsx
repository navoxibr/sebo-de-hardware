"use client";

import { Star } from "lucide-react";

export function NotaEstrelas({ nota, mostrarTexto = true }: { nota: number; mostrarTexto?: boolean }) {
  const preenchidas = Math.round(nota);
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className="inline-flex items-center gap-0.5 text-petroleo">
        {Array.from({ length: 5 }, (_, indice) => (
          <Star
            key={indice}
            className={`size-4 ${indice < preenchidas ? "fill-current" : "text-borda"}`}
            strokeWidth={1.75}
          />
        ))}
      </span>
      <span className="sr-only">{nota.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} de 5 estrelas</span>
      {mostrarTexto ? <span className="font-semibold tabular-nums">{nota.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</span> : null}
    </span>
  );
}
