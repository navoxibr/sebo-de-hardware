import Image from "next/image";
import { ICONE_CATEGORIA } from "@/components/produto/card-produto";
import { formatarPreco } from "@/lib/format";
import type { Pagamento, Totais } from "@/lib/pedido";
import type { Produto } from "@/lib/types";

export function ResumoPedido({ produtos, totais, pagamento }: { produtos: Produto[]; totais: Totais; pagamento: Pagamento }) {
  return (
    <div>
      <ul className="flex flex-col gap-3">
        {produtos.map((p) => {
          const Icone = ICONE_CATEGORIA[p.categoria];
          return (
            <li key={p.slug} className="flex gap-3">
              <div className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-creme-escuro">
                {p.imagens[0] ? (
                  <Image src={p.imagens[0]} alt="" fill sizes="56px" className="object-cover" />
                ) : (
                  <Icone aria-hidden strokeWidth={1.25} className="size-6 text-petroleo/70" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-tinta-suave">{p.marca}</p>
                <p className="leading-snug font-semibold">{p.modelo}</p>
              </div>
              <p className="font-semibold tabular-nums">{formatarPreco(pagamento === "pix" ? p.precoPix : p.preco)}</p>
            </li>
          );
        })}
      </ul>
      <dl className="mt-5 flex flex-col gap-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between"><dt>Peças {pagamento === "pix" ? "no Pix" : ""}</dt><dd className="tabular-nums">{formatarPreco(totais.subtotal)}</dd></div>
        <div className="flex justify-between"><dt>Frete</dt><dd className="tabular-nums">{formatarPreco(totais.frete)}</dd></div>
        {totais.desconto > 0 ? (
          <div className="flex justify-between text-sucesso"><dt>Cupom</dt><dd className="tabular-nums">−{formatarPreco(totais.desconto)}</dd></div>
        ) : null}
        {(totais.juros ?? 0) > 0 ? <div className="flex justify-between"><dt>Juros do parcelamento</dt><dd className="tabular-nums">{formatarPreco(totais.juros!)}</dd></div> : null}
        <div className="flex items-baseline justify-between border-t border-border pt-3 text-base font-semibold">
          <dt>Total</dt>
          <dd className="font-display text-2xl font-extrabold tabular-nums">{formatarPreco(totais.total)}</dd>
        </div>
      </dl>
    </div>
  );
}
