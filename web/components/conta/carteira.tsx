"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CircleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { carteiraRespostaSchema, type CarteiraResposta, type LancamentoCarteira } from "@/lib/carteira/contrato";
import { formatarPreco } from "@/lib/format";

const ESTADO: Record<LancamentoCarteira["status"], string> = {
  em_analise: "Em análise", concluido: "Concluído", bloqueado: "Bloqueado", devolvido: "Devolvido",
};

function dataLancamento(valor: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "America/Sao_Paulo" }).format(new Date(valor));
}

export function CarteiraVendedor() {
  const [dados, setDados] = useState<CarteiraResposta | null>(null);
  const [pagina, setPagina] = useState(1);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async (numero: number) => {
    try {
      const resposta = await fetch(`/api/conta/carteira?page=${numero}`, { cache: "no-store" });
      const corpo = await resposta.json() as unknown;
      if (!resposta.ok) throw new Error(typeof corpo === "object" && corpo !== null && "erro" in corpo && typeof corpo.erro === "string" ? corpo.erro : "Não foi possível carregar a carteira.");
      const validado = carteiraRespostaSchema.safeParse(corpo);
      if (!validado.success) throw new Error("A resposta da carteira está incompleta. Tente novamente.");
      setErro(null);
      setDados(validado.data);
      setPagina(validado.data.pagina);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível carregar a carteira.");
    }
  }, []);

  useEffect(() => { void Promise.resolve().then(() => carregar(1)); }, [carregar]);

  return <section className="flex min-w-0 flex-col gap-6" aria-labelledby="titulo-carteira">
    <header><h2 id="titulo-carteira" className="text-h2">Carteira</h2><p className="mt-2 max-w-[60ch] text-sm text-tinta-suave">Acompanhe valores e movimentações das suas vendas.</p></header>
    {dados?.dadosDemonstracao ? <p role="note" className="rounded-lg border border-border bg-papel-escuro p-3 text-sm">Valores de demonstração. O extrato não representa um saldo ou pagamento real.</p> : null}
    {erro ? <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-border p-4 text-sm"><p>{erro}</p><Button variant="outline" onClick={() => void carregar(pagina)}>Tentar novamente</Button></div> : null}
    {!dados && !erro ? <p role="status" className="text-sm text-tinta-suave">Carregando carteira…</p> : null}
    {dados ? <>
      <section aria-labelledby="titulo-saldos">
        <h3 id="titulo-saldos" className="text-lg font-semibold">Saldos</h3>
        <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-bloco border border-border bg-papel p-4"><dt className="text-sm text-tinta-suave">Disponível</dt><dd className="mt-2 font-display text-2xl font-extrabold tabular-nums">{formatarPreco(dados.saldos.disponivel)}</dd></div>
          <div className="rounded-bloco border border-border bg-papel p-4"><dt className="text-sm text-tinta-suave">Em análise</dt><dd className="mt-2 font-display text-2xl font-extrabold tabular-nums">{formatarPreco(dados.saldos.emAnalise)}</dd></div>
          <div className="rounded-bloco border border-border bg-papel p-4"><dt className="text-sm text-tinta-suave">Bloqueado por disputa</dt><dd className="mt-2 font-display text-2xl font-extrabold tabular-nums">{formatarPreco(dados.saldos.bloqueadoPorDisputa)}</dd></div>
        </dl>
      </section>
      {dados.saldos.disputaAberta && dados.saldos.bloqueadoPorDisputa > 0 ? <aside className="flex items-start gap-3 rounded-xl border border-aviso bg-aviso-fundo p-4 text-sm" aria-label="Repasse bloqueado por disputa"><CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-aviso" /><p><strong className="block">Repasse bloqueado durante a disputa</strong><span className="mt-1 block">{formatarPreco(dados.saldos.bloqueadoPorDisputa)} permanecem retidos até a análise ser concluída.</span></p></aside> : null}
      <section aria-labelledby="titulo-extrato" className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-2"><div><h3 id="titulo-extrato" className="text-lg font-semibold">Extrato</h3><p className="mt-1 text-sm text-tinta-suave">{dados.totalItens} movimentações</p></div><p className="text-sm text-tinta-suave">Página {dados.pagina} de {dados.totalPaginas}</p></div>
        <div className="mt-3 hidden md:block">
          <Table><TableHeader><TableRow><TableHead>Movimentação</TableHead><TableHead>Data</TableHead><TableHead>Estado</TableHead><TableHead className="text-right">Valor</TableHead></TableRow></TableHeader><TableBody>{dados.lancamentos.map((item) => <TableRow key={item.id}><TableCell><LancamentoCellDescricao item={item} /></TableCell><TableCell>{dataLancamento(item.data)}</TableCell><TableCell><span className="flex items-center gap-2"><Badge variant={item.status === "bloqueado" ? "destructive" : item.status === "concluido" ? "secondary" : "outline"}>{ESTADO[item.status]}</Badge>{item.disputaId ? <span className="text-xs text-tinta-suave">Disputa {item.disputaId.replace("disputa-", "#")}</span> : null}</span></TableCell><TableCell className="text-right font-semibold tabular-nums">{formatarPreco(item.valor)}</TableCell></TableRow>)}</TableBody></Table>
        </div>
        <ul className="mt-3 divide-y divide-border border-y border-border md:hidden" aria-label="Movimentações da carteira">{dados.lancamentos.map((item) => <li key={item.id} className="grid gap-2 py-4"><div className="flex items-start justify-between gap-3"><LancamentoDescricao item={item} /><strong className="shrink-0 tabular-nums">{formatarPreco(item.valor)}</strong></div><div className="flex flex-wrap items-center justify-between gap-2 text-sm text-tinta-suave"><span>{dataLancamento(item.data)}</span><Badge variant={item.status === "bloqueado" ? "destructive" : item.status === "concluido" ? "secondary" : "outline"}>{ESTADO[item.status]}</Badge></div>{item.disputaId ? <p className="text-sm text-aviso">Repasse retido durante disputa {item.disputaId.replace("disputa-", "#")}.</p> : null}</li>)}</ul>
        {dados.totalPaginas > 1 ? <nav aria-label="Paginação do extrato" className="mt-4 flex items-center justify-between gap-3"><Button variant="outline" disabled={pagina <= 1} onClick={() => void carregar(pagina - 1)}><ArrowLeft aria-hidden /> Anterior</Button><span className="text-sm text-tinta-suave">Página {pagina} de {dados.totalPaginas}</span><Button variant="outline" disabled={pagina >= dados.totalPaginas} onClick={() => void carregar(pagina + 1)}>Próxima <ArrowRight aria-hidden /></Button></nav> : null}
      </section>
      <p className="max-w-[65ch] rounded-xl border border-border bg-papel-escuro p-4 text-sm text-tinta-suave">Cadastro de chave Pix e solicitação de saque estarão disponíveis na próxima etapa da carteira. Nenhum pagamento é iniciado por esta tela.</p>
    </> : null}
  </section>;
}

function LancamentoDescricao({ item }: { item: LancamentoCarteira }) { return <span className="min-w-0 break-words font-medium">{item.descricao}</span>; }
function LancamentoCellDescricao({ item }: { item: LancamentoCarteira }) { return <span className="max-w-64 break-words font-medium">{item.descricao}</span>; }
