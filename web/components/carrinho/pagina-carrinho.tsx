"use client";

import Link from "next/link";
import { LinhaItem } from "./linha-item";
import { CardProduto } from "@/components/produto/card-produto";
import { Button, buttonVariants } from "@/components/ui/button";
import { useProdutos } from "@/hooks/use-produtos-carrinho";
import { useLoja } from "@/lib/carrinho";
import { formatarPreco } from "@/lib/format";
import { somarParcelas } from "@/lib/pedido";
import { produtoEstaDisponivel, type Produto } from "@/lib/types";

export function PaginaCarrinho({ sugestoes }: { sugestoes: Produto[] }) {
  const slugs = useLoja((s) => s.itens);
  const remover = useLoja((s) => s.remover);
  const { produtos, carregando } = useProdutos(slugs);
  const disponiveis = produtos.filter((p) => produtoEstaDisponivel(p.status));
  const indisponiveis = produtos.filter((p) => !produtoEstaDisponivel(p.status));
  const totalPix = disponiveis.reduce((n, p) => n + p.precoPix, 0);
  const parcelas = somarParcelas(disponiveis);
  const parcela = parcelas.at(-1);

  if (slugs.length === 0) {
    return (
      <div className="flex flex-col gap-8">
        <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
          <h2 className="text-h2">Seu carrinho está vazio.</h2>
          <p className="max-w-[56ch]">Que tal começar pelas peças que chegaram essa semana?</p>
          <Link href="/busca?ordenar=recentes" className={buttonVariants({ size: "lg" })}>
            Ver o que chegou
          </Link>
        </div>
        {sugestoes.length > 0 ? (
          <section aria-labelledby="sug" className="flex flex-col gap-4">
            <h2 id="sug" className="text-h2">Chegou essa semana</h2>
            <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {sugestoes.map((p, i) => (
                <li key={p.id}><CardProduto produto={p} prioridade={i < 2} className="h-full" /></li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-12">
      <div>
        {carregando ? (
          <p role="status" className="py-8">Carregando…</p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {produtos.map((p) => (
              <LinhaItem key={p.slug} produto={p} />
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm text-tinta-suave">Peça única: ela não fica reservada no carrinho até o pagamento.</p>
      </div>

      <aside aria-label="Resumo" className="h-fit rounded-bloco border border-border bg-papel p-6 lg:sticky lg:top-40">
        <h2 className="font-sans! text-lg font-semibold">Resumo</h2>
        <dl className="mt-4 flex flex-col gap-2 text-sm">
          <div className="flex justify-between">
            <dt>{disponiveis.length} {disponiveis.length === 1 ? "peça" : "peças"}</dt>
            <dd className="tabular-nums">{formatarPreco(totalPix)} no Pix</dd>
          </div>
          <div className="flex justify-between text-tinta-suave">
            <dt>No cartão</dt>
            <dd className="tabular-nums">{parcela ? `${parcela.quantidade}× de ${formatarPreco(parcela.valor)} ${parcela.taxaJuros === 0 ? "sem juros" : "com juros"}` : "Consulte no checkout"}</dd>
          </div>
          <p className="text-tinta-suave">Frete calculado no checkout.</p>
        </dl>

        {indisponiveis.length > 0 ? (
          <div className="mt-4 rounded-xl bg-creme-escuro p-3 text-sm">
            <p>{indisponiveis.length} {indisponiveis.length === 1 ? "peça está indisponível" : "peças estão indisponíveis"} e não entram no total.</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => indisponiveis.forEach((p) => remover(p.slug))}>
              Remover indisponíveis
            </Button>
          </div>
        ) : null}

        <div className="mt-5 flex flex-col gap-2">
          {disponiveis.length > 0 ? (
            <Link href="/checkout" className={buttonVariants({ size: "lg", className: "h-12" })}>
              Finalizar compra
            </Link>
          ) : (
            <Button size="lg" disabled className="h-12">Finalizar compra</Button>
          )}
          <Link href="/busca?ordenar=recentes" className={buttonVariants({ variant: "ghost" })}>
            Continuar comprando
          </Link>
        </div>
      </aside>
    </div>
  );
}
