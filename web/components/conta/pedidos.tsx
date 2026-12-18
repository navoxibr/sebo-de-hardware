"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useLoja } from "@/lib/carrinho";
import { formatarPreco } from "@/lib/format";
import { FRETES, type Pedido } from "@/lib/pedido";

const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" });

export function Status({ pedido }: { pedido: Pedido }) {
  const pago = pedido.status === "pago";
  return (
    <span className={`inline-flex h-6 items-center rounded-full px-2.5 font-sans text-xs font-semibold ${pago ? "bg-sucesso-fundo text-sucesso" : "bg-creme-escuro text-foreground border border-border"}`}>
      {pago ? "Pago" : "Aguardando pagamento"}
    </span>
  );
}

export function ListaPedidos() {
  const pedidos = useLoja((s) => s.pedidos);
  if (pedidos.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">Você ainda não fez pedidos.</h2>
        <p>Quando comprar, o pedido aparece aqui com status e resumo.</p>
        <Link href="/busca?ordenar=recentes" className={buttonVariants({ size: "lg" })}>Ver o que chegou</Link>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {pedidos.map((p) => (
        <li key={p.id}>
          <Link href={`/conta/pedidos/${p.id}`} className="flex items-center gap-4 rounded-xl border border-border bg-papel p-4 transition-colors duration-(--dur-rapida) hover:bg-creme-escuro">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold">Pedido #{p.id} <Status pedido={p} /></p>
              <p className="truncate text-sm text-tinta-suave">{data.format(new Date(p.criadoEm))} · {p.itens.map((i) => i.nome).join(", ")}</p>
            </div>
            <p className="font-display text-xl font-extrabold tabular-nums">{formatarPreco(p.totais.total)}</p>
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function DetalhePedido({ id }: { id: string }) {
  const p = useLoja((s) => s.pedidos.find((x) => x.id === id));
  if (!p) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">Não achamos esse pedido.</h2>
        <Link href="/conta/pedidos" className={buttonVariants()}>Ver meus pedidos</Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/conta/pedidos" className="text-sm font-semibold text-cobre-texto underline">Todos os pedidos</Link>
        <h2 className="mt-2 flex flex-wrap items-center gap-3 text-h2">Pedido #{p.id} <Status pedido={p} /></h2>
        <p className="text-sm text-tinta-suave">Feito em {data.format(new Date(p.criadoEm))}</p>
      </div>

      <ol className="flex max-w-xl flex-col gap-3">
        <li className="rounded-xl bg-papel p-4"><span className="font-semibold">Pedido feito</span></li>
        <li className="rounded-xl bg-papel p-4">
          <span className="font-semibold">{p.status === "pago" ? "Pagamento aprovado" : "Aguardando pagamento"}</span>
          {p.pagamento === "pix" && p.status !== "pago" ? (
            <p className="mt-1 text-sm">
              <Link href={`/pedido/${p.id}/obrigado`} className="font-semibold text-cobre-texto underline">Ver o código Pix</Link>
            </p>
          ) : null}
        </li>
        <li className="rounded-xl border border-dashed border-border p-4 text-sm text-tinta-suave">
          O código de rastreio aparece aqui quando a peça for enviada.
        </li>
      </ol>

      <section aria-labelledby="itens" className="flex max-w-xl flex-col gap-2">
        <h3 id="itens" className="text-lg font-semibold">Peças</h3>
        <ul className="divide-y divide-border rounded-xl border border-border bg-papel">
          {p.itens.map((i) => (
            <li key={i.slug} className="flex justify-between gap-3 p-4">
              <Link href={`/p/${i.slug}`} className="hover:underline">{i.nome}</Link>
              <span className="tabular-nums">{formatarPreco(i.valor)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 flex flex-col gap-1 text-sm">
          <div className="flex justify-between"><dt>Frete ({FRETES[p.envio].nome})</dt><dd className="tabular-nums">{formatarPreco(p.totais.frete)}</dd></div>
          {p.totais.desconto > 0 ? <div className="flex justify-between text-sucesso"><dt>Cupom</dt><dd className="tabular-nums">−{formatarPreco(p.totais.desconto)}</dd></div> : null}
          <div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatarPreco(p.totais.total)}</dd></div>
        </dl>
      </section>

      <section aria-labelledby="ent" className="max-w-xl">
        <h3 id="ent" className="text-lg font-semibold">Entrega</h3>
        <p>{p.endereco}</p>
        <p className="text-sm text-tinta-suave">{FRETES[p.envio].nome} · {FRETES[p.envio].prazo}</p>
      </section>
    </div>
  );
}
