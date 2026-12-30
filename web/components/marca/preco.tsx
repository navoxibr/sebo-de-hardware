import { formatarPreco } from "@/lib/format";
import type { Produto } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Preco({
  produto,
  tamanho = "md",
  className,
}: {
  produto: Pick<Produto, "precoPix" | "parcelas">;
  tamanho?: "md" | "lg";
  className?: string;
}) {
  const parcela = produto.parcelas.at(-1);
  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      <p className="flex flex-wrap items-baseline gap-x-1.5">
        <span
          className={cn(
            "font-sans font-bold leading-none tabular-nums",
            tamanho === "lg" ? "text-4xl" : "text-2xl sm:text-3xl",
          )}
        >
          {formatarPreco(produto.precoPix)}
        </span>
        <span className="text-sm font-medium">no Pix</span>
      </p>
      {parcela && parcela.quantidade > 1 ? <p className="text-sm text-tinta-suave tabular-nums">
        ou {parcela.quantidade}× de {formatarPreco(parcela.valor)} {parcela.taxaJuros === 0 ? "sem juros" : "com juros"}
      </p> : null}
    </div>
  );
}
