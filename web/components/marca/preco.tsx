import { REGRAS } from "@/lib/config";
import { formatarPreco } from "@/lib/format";
import { precoPix, valorParcela } from "@/lib/preco";
import type { Produto } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Preco({
  produto,
  tamanho = "md",
  className,
}: {
  produto: Pick<Produto, "preco">;
  tamanho?: "md" | "lg";
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      <p className="flex flex-wrap items-baseline gap-x-1.5">
        <span
          className={cn(
            "font-sans font-bold leading-none tabular-nums",
            tamanho === "lg" ? "text-4xl" : "text-2xl sm:text-3xl",
          )}
        >
          {formatarPreco(precoPix(produto))}
        </span>
        <span className="text-sm font-medium">no Pix</span>
      </p>
      <p className="text-sm text-tinta-suave tabular-nums">
        ou {REGRAS.parcelasMax}× de{" "}
        {formatarPreco(valorParcela(produto.preco, REGRAS.parcelasMax))} sem
        juros
      </p>
    </div>
  );
}
