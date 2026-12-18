import { cn } from "@/lib/utils";
import type { ItemEtiqueta } from "@/lib/types";

interface Props {
  itens: [ItemEtiqueta, ItemEtiqueta, ItemEtiqueta];
  /** Código curto da peça, estilo embalagem (ex.: KD32S22/8G). */
  codigo?: string;
  tamanho?: "sm" | "lg" | "linha";
  className?: string;
}

/**
 * Elemento-assinatura da marca: a faixa branca de especificação da embalagem.
 * Três valores grandes (serifa) com rótulo pequeno embaixo, e o código da peça.
 */
export function EtiquetaGarimpo({
  itens,
  codigo,
  tamanho = "sm",
  className,
}: Props) {
  const grande = tamanho === "lg";
  if (tamanho === "linha") {
    return (
      <p className={cn("text-sm text-tinta-suave tabular-nums", className)}>
        {itens.map((i) => i.valor).join(" · ")}
      </p>
    );
  }
  return (
    <div
      className={cn(
        "rounded-md border border-border bg-creme-escuro text-foreground",
        grande ? "px-5 py-4" : "px-3 py-2.5",
        className,
      )}
    >
      <dl className="flex flex-wrap justify-between gap-x-4 gap-y-2">
        {itens.map((item) => (
          <div key={item.rotulo} className="flex flex-col-reverse">
            <dt className="text-xs text-tinta-suave">{item.rotulo}</dt>
            <dd
              className={cn(
                "font-sans font-semibold leading-none tabular-nums",
                grande ? "text-2xl" : "text-base",
              )}
            >
              {item.valor}
            </dd>
          </div>
        ))}
      </dl>
      {codigo ? (
        <p
          className={cn(
            "mt-2 border-t border-border pt-1.5 font-sans font-medium text-tinta-suave tabular-nums",
            grande ? "text-base" : "text-xs",
          )}
        >
          {codigo}
        </p>
      ) : null}
    </div>
  );
}
