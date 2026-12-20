import { formatarPreco } from "@/lib/format";
import type { Produto } from "@/lib/types";
import { cn } from "@/lib/utils";

/** "Nova: R$ 1.899, você economiza 39%". O dado que mais pesa para quem compra usado. */
export function ComparaNovo({
  produto,
  className,
}: {
  produto: Pick<Produto, "precoPix" | "economiaPercentual" | "precoNovo">;
  className?: string;
}) {
  const economia = produto.economiaPercentual;
  return (
    <p className={cn("text-sm text-tinta-suave", className)}>
      Nova: <s className="tabular-nums">{formatarPreco(produto.precoNovo)}</s>
      {economia > 0 ? (
        <>
          {" "}
          <span className="font-semibold text-cobre-texto">−{economia}%</span>
        </>
      ) : null}
      <span className="sr-only">
        . Preço no Pix {formatarPreco(produto.precoPix)}
      </span>
    </p>
  );
}
