"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, ChevronRight, Copy } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmarRecebimento } from "@/components/pedido/confirmar-recebimento";
import { LinhaDoTempoPedido } from "@/components/pedido/linha-do-tempo";
import { StatusDisputa } from "@/components/pedido/status-disputa";
import type { Pedido, ResumoPedido } from "@/lib/api/checkout/contrato";
import { estadoInicialPedido, estadoPedidoRotulo, podeAbrirDisputa, urlRastreioSegura } from "@/lib/pedido";
import { formatarData, formatarPreco } from "@/lib/format";

function mensagemStatus(status: Pedido["statusPagamento"]) {
  if (status === "pago") return "Pago";
  if (status === "expirado") return "Pix vencido";
  if (status === "recusado") return "Pagamento recusado";
  return "Aguardando pagamento";
}

export function Status({ pedido }: { pedido: Pedido | ResumoPedido }) {
  const estado = pedido.acompanhamento?.estado ?? estadoInicialPedido(pedido.statusPagamento);
  const rotulo = estadoPedidoRotulo(estado);
  const pago = ["pago", "entregue", "concluido"].includes(estado);
  return (
    <span className={`inline-flex h-6 items-center rounded-full px-2.5 font-sans text-xs font-semibold ${pago ? "bg-sucesso-fundo text-sucesso" : "border border-border bg-creme-escuro text-foreground"}`}>
      {estado === "aguardando_pagamento" ? mensagemStatus(pedido.statusPagamento) : rotulo}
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
  const [erroCopiaRastreio, setErroCopiaRastreio] = useState<string | null>(null);
  const [rastreioCopiado, setRastreioCopiado] = useState(false);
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
  const urlRastreio = urlRastreioSegura(pedido.acompanhamento?.rastreio?.url);
  const prazoContestacao = pedido.acompanhamento?.prazoContestacaoAte;
  const pedidoEntregue = pedido.acompanhamento?.estado === "entregue";
  const prazoAberto = podeAbrirDisputa(pedido);
  async function copiarRastreio() {
    const codigo = pedido?.acompanhamento?.rastreio?.codigo;
    if (!codigo) return;
    try {
      await navigator.clipboard.writeText(codigo);
      setRastreioCopiado(true);
      setErroCopiaRastreio(null);
      window.setTimeout(() => setRastreioCopiado(false), 1800);
    } catch {
      setErroCopiaRastreio("Não foi possível copiar o código. Selecione e copie o texto do rastreio.");
    }
  }
  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/conta/pedidos" className="text-sm font-semibold text-cobre-texto underline">Todos os pedidos</Link>
        <h2 className="mt-2 flex flex-wrap items-center gap-3 text-h2">Pedido #{pedido.id} <Status pedido={pedido} /></h2>
        <p className="text-sm text-tinta-suave">Feito em {formatarData(pedido.criadoEm)}</p>
      </div>

        {pedido.acompanhamento?.disputa ? <StatusDisputa disputa={pedido.acompanhamento.disputa} demonstracao={pedido.demonstracao} /> : null}

      <LinhaDoTempoPedido pedido={pedido} />

      {pedido.pagamento === "pix" && pedido.statusPagamento !== "pago" ? <p className="max-w-xl text-sm"><Link href={`/pedido/${encodeURIComponent(pedido.id)}/obrigado`} className="font-semibold text-cobre-texto underline">Ver o código Pix</Link></p> : null}

      {pedido.acompanhamento?.rastreio ? (
        <section aria-labelledby="rastreio-pedido" className="max-w-xl">
          <h3 id="rastreio-pedido" className="text-lg font-semibold">Rastreio</h3>
          <dl className="mt-2 flex flex-col gap-1 text-sm">
            <div className="flex flex-wrap gap-x-2"><dt className="text-tinta-suave">Transportadora</dt><dd>{pedido.acompanhamento.rastreio.transportadora}</dd></div>
            <div className="flex flex-wrap gap-x-2"><dt className="text-tinta-suave">Código</dt><dd className="font-mono">{pedido.acompanhamento.rastreio.codigo}</dd></div>
          </dl>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" size="sm" onClick={() => void copiarRastreio()}>
              {rastreioCopiado ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
              {rastreioCopiado ? "Código copiado" : "Copiar código"}
            </Button>
            {urlRastreio ? <a href={urlRastreio} target="_blank" rel="noopener noreferrer" className="inline-flex font-semibold text-petroleo underline underline-offset-4">Acompanhar na transportadora <span className="sr-only"> (abre em nova aba)</span></a> : <span className="text-sm text-tinta-suave">O link de rastreio ainda não está disponível.</span>}
          </div>
          {erroCopiaRastreio ? <p role="alert" className="mt-2 text-sm text-destrutivo">{erroCopiaRastreio}</p> : null}
        </section>
      ) : null}

      {pedidoEntregue && prazoContestacao ? (
        <section aria-labelledby="recebimento-pedido" className="flex max-w-xl flex-col items-start gap-3 rounded-xl border border-border bg-papel p-4">
          <div>
            <h3 id="recebimento-pedido" className="font-semibold">Recebimento e contestação</h3>
            <p className="mt-1 text-sm text-tinta-suave">{prazoAberto ? "Você pode contestar até" : "O prazo de contestação terminou em"} {formatarData(prazoContestacao)}.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ConfirmarRecebimento pedido={pedido} aoConfirmar={setPedido} />
            {prazoAberto ? <Link className={buttonVariants({ variant: "outline" })} href={`/conta/pedidos/${encodeURIComponent(pedido.id)}/disputa`}>Abrir disputa</Link> : null}
          </div>
        </section>
      ) : null}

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
