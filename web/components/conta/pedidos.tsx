"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Pedido, ResumoPedido } from "@/lib/api/checkout/contrato";
import { formatarData, formatarPreco } from "@/lib/format";

function mensagemStatus(status: Pedido["statusPagamento"]) {
  if (status === "pago") return "Pago";
  if (status === "expirado") return "Pix vencido";
  if (status === "recusado") return "Pagamento recusado";
  return "Aguardando pagamento";
}

export function Status({ pedido }: { pedido: Pedido | ResumoPedido }) {
  const pago = pedido.statusPagamento === "pago";
  return (
    <span className={`inline-flex h-6 items-center rounded-full px-2.5 font-sans text-xs font-semibold ${pago ? "bg-sucesso-fundo text-sucesso" : "border border-border bg-creme-escuro text-foreground"}`}>
      {mensagemStatus(pedido.statusPagamento)}
    </span>
  );
}

export function ListaPedidos() {
  const [pedidos, setPedidos] = useState<ResumoPedido[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    let ativo = true;
    void fetch("/api/conta/pedidos", { cache: "no-store" }).then(async (resposta) => {
      const dados = await resposta.json() as { pedidos?: ResumoPedido[]; erro?: string };
      if (!resposta.ok) throw new Error(dados.erro ?? "Não foi possível carregar seus pedidos.");
      if (ativo) setPedidos(dados.pedidos ?? []);
    }).catch((falha: unknown) => ativo && setErro(falha instanceof Error ? falha.message : "Não foi possível carregar seus pedidos."));
    return () => { ativo = false; };
  }, []);

  if (erro) return <div className="flex flex-col items-start gap-3"><p role="alert">{erro}</p><Button variant="outline" onClick={() => window.location.reload()}>Tentar novamente</Button></div>;
  if (!pedidos) return <p role="status">Carregando pedidos…</p>;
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
      {pedidos.map((pedido) => (
        <li key={pedido.id}>
          <Link href={`/conta/pedidos/${encodeURIComponent(pedido.id)}`} className="flex items-center gap-4 rounded-xl border border-border bg-papel p-4 transition-colors duration-(--dur-rapida) hover:bg-creme-escuro">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold">Pedido #{pedido.id} <Status pedido={pedido} /></p>
              <p className="truncate text-sm text-tinta-suave">{formatarData(pedido.criadoEm)} · {pedido.itens.map((item) => item.nome).join(", ")}</p>
            </div>
            <p className="font-display text-xl font-extrabold tabular-nums">{formatarPreco(pedido.totais.total ?? 0)}</p>
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function DetalhePedido({ id }: { id: string }) {
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    let ativo = true;
    void fetch(`/api/conta/pedidos/${encodeURIComponent(id)}`, { cache: "no-store" }).then(async (resposta) => {
      const dados = await resposta.json() as Pedido & { erro?: string };
      if (!resposta.ok) throw new Error(dados.erro ?? "Não encontramos esse pedido na sua conta.");
      if (ativo) setPedido(dados);
    }).catch((falha: unknown) => ativo && setErro(falha instanceof Error ? falha.message : "Não encontramos esse pedido na sua conta."));
    return () => { ativo = false; };
  }, [id]);

  if (erro) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">Não achamos esse pedido na sua conta.</h2>
        <p>{erro}</p>
        <Link href="/conta/pedidos" className={buttonVariants()}>Ver meus pedidos</Link>
      </div>
    );
  }
  if (!pedido) return <p role="status">Carregando pedido…</p>;
  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/conta/pedidos" className="text-sm font-semibold text-cobre-texto underline">Todos os pedidos</Link>
        <h2 className="mt-2 flex flex-wrap items-center gap-3 text-h2">Pedido #{pedido.id} <Status pedido={pedido} /></h2>
        <p className="text-sm text-tinta-suave">Feito em {formatarData(pedido.criadoEm)}</p>
      </div>

      <ol className="flex max-w-xl flex-col gap-3">
        <li className="rounded-xl bg-papel p-4"><span className="font-semibold">Pedido feito</span></li>
        <li className="rounded-xl bg-papel p-4">
          <span className="font-semibold">{mensagemStatus(pedido.statusPagamento)}</span>
          {pedido.pagamento === "pix" && pedido.statusPagamento !== "pago" ? <p className="mt-1 text-sm"><Link href={`/pedido/${encodeURIComponent(pedido.id)}/obrigado`} className="font-semibold text-cobre-texto underline">Ver o código Pix</Link></p> : null}
        </li>
        <li className="rounded-xl border border-dashed border-border p-4 text-sm text-tinta-suave">O código de rastreio aparece aqui quando a peça for enviada.</li>
      </ol>

      {pedido.grupos.map((grupo) => (
        <section key={grupo.id} aria-label={`Pedido do vendedor ${grupo.vendedorNome}`} className="flex max-w-xl flex-col gap-2">
          <h3 className="text-lg font-semibold">Peças · {grupo.vendedorNome}</h3>
          <ul className="divide-y divide-border rounded-xl border border-border bg-papel">
            {grupo.itens.map((item) => <li key={item.slug} className="flex justify-between gap-3 p-4"><Link href={`/p/${item.slug}`} className="hover:underline">{item.nome}</Link><span className="tabular-nums">{formatarPreco(item.valor)}</span></li>)}
          </ul>
          <dl className="mt-2 flex flex-col gap-1 text-sm">
            <div className="flex justify-between"><dt>Frete · {grupo.prazoFrete}</dt><dd className="tabular-nums">{formatarPreco(grupo.frete)}</dd></div>
          </dl>
        </section>
      ))}

      <section aria-labelledby="totais-pedido" className="max-w-xl">
        <h3 id="totais-pedido" className="text-lg font-semibold">Totais</h3>
        <dl className="mt-2 flex flex-col gap-1 text-sm">
          <div className="flex justify-between"><dt>Peças</dt><dd className="tabular-nums">{formatarPreco(pedido.totais.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Frete</dt><dd className="tabular-nums">{pedido.totais.frete === null ? "—" : formatarPreco(pedido.totais.frete)}</dd></div>
          {pedido.totais.desconto > 0 ? <div className="flex justify-between text-sucesso"><dt>Descontos</dt><dd className="tabular-nums">−{formatarPreco(pedido.totais.desconto)}</dd></div> : null}
          <div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatarPreco(pedido.totais.total ?? 0)}</dd></div>
        </dl>
      </section>

      <section aria-labelledby="ent" className="max-w-xl">
        <h3 id="ent" className="text-lg font-semibold">Entrega</h3>
        <p>{pedido.endereco.rua}, {pedido.endereco.numero} · {pedido.endereco.bairro}, {pedido.endereco.cidade}/{pedido.endereco.uf} · CEP {pedido.endereco.cep}</p>
      </section>
    </div>
  );
}
