"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CircleAlert, Info, Download } from "lucide-react";
import { BloqueioVerificacao } from "@/components/conta/bloqueio-verificacao";
import { ChavePix } from "@/components/conta/chave-pix";
import { Saque } from "@/components/conta/saque";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  carteiraRespostaSchema,
  chavePixRespostaSchema,
  saqueRespostaSchema,
  type CarteiraResposta,
  type LancamentoCarteira,
  type ChavePixResposta,
  type SaqueResposta,
} from "@/lib/carteira/contrato";
import { formatarData, formatarPreco } from "@/lib/format";

const ESTADO: Record<LancamentoCarteira["status"], string> = {
  em_analise: "Em análise",
  concluido: "Concluído",
  bloqueado: "Bloqueado",
  devolvido: "Devolvido",
  em_processamento: "Em processamento",
  pago: "Pago",
  falhou: "Falhou",
};

function statusVariant(status: LancamentoCarteira["status"]) {
  if (status === "bloqueado" || status === "falhou") return "destructive" as const;
  if (status === "concluido" || status === "pago") return "secondary" as const;
  return "outline" as const;
}

async function mensagemErro(resposta: Response, padrao: string) {
  const corpo = await resposta.json().catch(() => null) as unknown;
  return typeof corpo === "object" && corpo !== null && "erro" in corpo && typeof corpo.erro === "string" ? corpo.erro : padrao;
}

function CellComposicao({ valor, claro = false }: { valor: number | undefined; claro?: boolean }) {
  if (valor === undefined) return <span aria-label="Não se aplica">—</span>;
  return <span className={claro ? "font-semibold tabular-nums" : "tabular-nums"}>{formatarPreco(valor)}</span>;
}

const DATA_CARTEIRA = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "America/Sao_Paulo" });
function dataCarteira(valor: string) { return DATA_CARTEIRA.format(new Date(valor)); }

export function CarteiraVendedor() {
  const [dados, setDados] = useState<CarteiraResposta | null>(null);
  const [pagina, setPagina] = useState(1);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async (numero: number) => {
    try {
      const resposta = await fetch(`/api/conta/carteira?page=${numero}`, { cache: "no-store" });
      if (!resposta.ok) throw new Error(await mensagemErro(resposta, "Não foi possível carregar a carteira."));
      const validado = carteiraRespostaSchema.safeParse(await resposta.json() as unknown);
      if (!validado.success) throw new Error("A resposta da carteira está incompleta. Tente novamente.");
      setErro(null);
      setDados(validado.data);
      setPagina(validado.data.pagina);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível carregar a carteira.");
    }
  }, []);

  useEffect(() => { void Promise.resolve().then(() => carregar(1)); }, [carregar]);

  const cadastrarChave = useCallback(async (): Promise<ChavePixResposta> => {
    const resposta = await fetch("/api/conta/carteira/chave-pix", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tipo: "cpf" }),
    });
    if (!resposta.ok) throw new Error(await mensagemErro(resposta, "Não foi possível cadastrar a chave Pix."));
    const resultado = chavePixRespostaSchema.safeParse(await resposta.json() as unknown);
    if (!resultado.success) throw new Error("A resposta do cadastro da chave Pix está incompleta.");
    return resultado.data;
  }, []);

  const confirmarChave = useCallback(async (desafioId: string, codigo: string): Promise<ChavePixResposta> => {
    const resposta = await fetch("/api/conta/carteira/chave-pix/confirmacao", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ desafioId, codigo }),
    });
    if (!resposta.ok) throw new Error(await mensagemErro(resposta, "Não foi possível confirmar a chave Pix."));
    const resultado = chavePixRespostaSchema.safeParse(await resposta.json() as unknown);
    if (!resultado.success) throw new Error("A resposta da confirmação da chave Pix está incompleta.");
    return resultado.data;
  }, []);

  const solicitarSaque = useCallback(async (valor: number, chaveIdempotencia: string): Promise<SaqueResposta> => {
    const resposta = await fetch("/api/conta/carteira/saques", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": chaveIdempotencia },
      body: JSON.stringify({ valor }),
    });
    if (!resposta.ok) throw new Error(await mensagemErro(resposta, "Não foi possível enviar o saque."));
    const resultado = saqueRespostaSchema.safeParse(await resposta.json() as unknown);
    if (!resultado.success) throw new Error("A resposta do saque está incompleta.");
    return resultado.data;
  }, []);

  return <section className="flex min-w-0 flex-col gap-6" aria-labelledby="titulo-carteira">
    <header><h2 id="titulo-carteira" className="text-h2">Carteira</h2><p className="mt-2 max-w-[60ch] text-sm text-tinta-suave">Acompanhe saldos, solicite saques e confira os valores das suas vendas.</p></header>
    {dados?.dadosDemonstracao ? <p role="note" className="rounded-lg border border-border bg-papel-escuro p-3 text-sm">Valores de demonstração. O extrato não representa um saldo ou pagamento real.</p> : null}
    {erro ? <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-border p-4 text-sm"><p>{erro}</p><Button variant="outline" onClick={() => void carregar(pagina)}>Tentar novamente</Button></div> : null}
    {!dados && !erro ? <p role="status" className="text-sm text-tinta-suave">Carregando carteira…</p> : null}
    {dados ? <>
      <section aria-labelledby="titulo-saldos">
        <h3 id="titulo-saldos" className="text-lg font-semibold">Saldos</h3>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="min-w-0 rounded-bloco border border-border bg-papel p-4"><dt className="text-sm text-tinta-suave">Disponível</dt><dd className="mt-2 text-right font-display text-2xl font-extrabold tabular-nums">{formatarPreco(dados.saldos.disponivel)}</dd></div>
          <div className="min-w-0 rounded-bloco border border-border bg-papel p-4"><dt className="text-sm text-tinta-suave">A liberar</dt><dd className="mt-2 text-right font-display text-2xl font-extrabold tabular-nums">{formatarPreco(dados.saldos.aLiberar)}</dd><dd className="mt-1 text-right text-sm text-tinta-suave">Previsão: {dados.saldos.previsaoLiberacao ? formatarData(dados.saldos.previsaoLiberacao) : "não informada"}</dd></div>
          <div className="min-w-0 rounded-bloco border border-border bg-papel p-4"><dt className="text-sm text-tinta-suave">Bloqueado por disputa</dt><dd className="mt-2 text-right font-display text-2xl font-extrabold tabular-nums">{formatarPreco(dados.saldos.bloqueadoPorDisputa)}</dd></div>
          <div className="min-w-0 rounded-bloco border border-border bg-papel p-4"><dt className="text-sm text-tinta-suave">Sacado</dt><dd className="mt-2 text-right font-display text-2xl font-extrabold tabular-nums">{formatarPreco(dados.saldos.sacado)}</dd></div>
        </dl>
      </section>
      {dados.saldos.disputaAberta && dados.saldos.bloqueadoPorDisputa > 0 ? <aside className="flex min-w-0 items-start gap-3 rounded-xl border border-aviso bg-aviso-fundo p-4 text-sm" aria-label="Repasse bloqueado por disputa"><CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-aviso" /><p><strong className="block">Repasse bloqueado durante a disputa</strong><span className="mt-1 block">{formatarPreco(dados.saldos.bloqueadoPorDisputa)} permanecem retidos até a análise ser concluída.</span></p></aside> : null}

      <div className="grid min-w-0 gap-6 rounded-bloco border border-border bg-papel p-4 md:grid-cols-2 md:p-5">
        <ChavePix
          chavePix={dados.chavePix}
          verificacao={dados.verificacao}
          onCadastrar={cadastrarChave}
          onConfirmar={confirmarChave}
          onConcluida={() => void carregar(pagina)}
        />
        <Saque
          saldoDisponivel={dados.saldos.disponivel}
          chavePix={dados.chavePix}
          verificacao={dados.verificacao}
          onSolicitar={solicitarSaque}
          onConcluido={() => void carregar(pagina)}
        />
        {dados.verificacao.status !== "aprovado" || !dados.verificacao.cpfVerificado ? <div className="md:col-span-2"><BloqueioVerificacao acao="sacar" status={dados.verificacao.status} motivo={dados.verificacao.motivo} /></div> : null}
      </div>

      <section aria-labelledby="titulo-extrato" className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><h3 id="titulo-extrato" className="text-lg font-semibold">Extrato</h3><p className="mt-1 text-sm text-tinta-suave">{dados.totalItens} movimentações</p></div>
          <div className="flex flex-wrap items-center gap-3"><p className="text-sm text-tinta-suave">Página {dados.pagina} de {dados.totalPaginas}</p><Button variant="outline" render={<a href="/api/conta/carteira/exportacao" download="extrato-carteira.csv" />}><Download data-icon="inline-start" aria-hidden="true" /> Exportar CSV</Button></div>
        </div>
        <div className="mt-3 hidden min-w-0 max-w-full xl:block">
          <Table scrollRegionLabel="Extrato da carteira com rolagem horizontal" className="w-full min-w-[860px] table-fixed">
            <TableHeader><TableRow><TableHead className="w-[21%]">Movimentação</TableHead><TableHead className="w-[14%] whitespace-nowrap">Data</TableHead><TableHead className="w-[17%]">Estado</TableHead><TableHead className="w-[9%] whitespace-nowrap text-right">Preço</TableHead><TableHead className="w-[9%] whitespace-nowrap text-right">Comissão</TableHead><TableHead className="w-[10%] whitespace-nowrap text-right"><TooltipProvider><Tooltip><TooltipTrigger render={<button type="button" className="inline-flex items-center gap-1 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo" aria-label="Sobre a taxa Pix">Taxa Pix <Info className="size-4" aria-hidden="true" /></button>} /><TooltipContent>Taxa informada pela API. Esta tela não calcula a tarifa.</TooltipContent></Tooltip></TooltipProvider></TableHead><TableHead className="w-[20%] whitespace-nowrap text-right">Líquido / valor</TableHead></TableRow></TableHeader>
            <TableBody>{dados.lancamentos.map((item) => <TableRow key={item.id}>
              <TableCell className="whitespace-normal"><LancamentoCellDescricao item={item} /></TableCell>
              <TableCell className="whitespace-nowrap">{dataCarteira(item.data)}</TableCell>
              <TableCell><span className="flex flex-wrap items-center gap-2"><Badge variant={statusVariant(item.status)}>{ESTADO[item.status]}</Badge>{item.disputaId ? <span className="text-xs text-tinta-suave">Disputa {item.disputaId.replace("disputa-", "#")}</span> : null}</span></TableCell>
              <TableCell className="whitespace-nowrap text-right"><CellComposicao valor={item.composicao?.preco} /></TableCell>
              <TableCell className="whitespace-nowrap text-right"><CellComposicao valor={item.composicao?.comissao} /></TableCell>
              <TableCell className="whitespace-nowrap text-right"><CellComposicao valor={item.composicao?.taxaPix} /></TableCell>
              <TableCell className="whitespace-nowrap text-right"><CellComposicao valor={item.composicao?.liquido ?? item.valor} claro /></TableCell>
            </TableRow>)}</TableBody>
          </Table>
        </div>
        <ul className="mt-3 divide-y divide-border border-y border-border xl:hidden" aria-label="Movimentações da carteira">{dados.lancamentos.map((item) => <li key={item.id} className="grid min-w-0 gap-3 py-4">
          <div className="flex min-w-0 items-start justify-between gap-3"><LancamentoDescricao item={item} /><strong className="shrink-0 tabular-nums">{formatarPreco(item.composicao?.liquido ?? item.valor)}</strong></div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-tinta-suave"><span>{dataCarteira(item.data)}</span><Badge variant={statusVariant(item.status)}>{ESTADO[item.status]}</Badge></div>
          {item.composicao ? <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-3 text-sm"><div><dt className="text-tinta-suave">Preço</dt><dd className="mt-0.5 tabular-nums">{formatarPreco(item.composicao.preco)}</dd></div><div><dt className="text-tinta-suave">Comissão</dt><dd className="mt-0.5 tabular-nums">{formatarPreco(item.composicao.comissao)}</dd></div><div><dt className="text-tinta-suave">Taxa Pix</dt><dd className="mt-0.5 tabular-nums">{formatarPreco(item.composicao.taxaPix)}</dd></div><div><dt className="text-tinta-suave">Líquido</dt><dd className="mt-0.5 font-semibold tabular-nums">{formatarPreco(item.composicao.liquido)}</dd></div></dl> : null}
          {item.disputaId ? <p className="text-sm text-aviso">Repasse retido durante disputa {item.disputaId.replace("disputa-", "#")}.</p> : null}
        </li>)}</ul>
        {dados.totalPaginas > 1 ? <nav aria-label="Paginação do extrato" className="mt-4 flex items-center justify-between gap-3"><Button variant="outline" disabled={pagina <= 1} onClick={() => void carregar(pagina - 1)}><ArrowLeft aria-hidden="true" /> Anterior</Button><span className="text-sm text-tinta-suave">Página {pagina} de {dados.totalPaginas}</span><Button variant="outline" disabled={pagina >= dados.totalPaginas} onClick={() => void carregar(pagina + 1)}>Próxima <ArrowRight aria-hidden="true" /></Button></nav> : null}
      </section>
    </> : null}
  </section>;
}

function LancamentoDescricao({ item }: { item: LancamentoCarteira }) { return <span className="min-w-0 break-words font-medium">{item.descricao}</span>; }
function LancamentoCellDescricao({ item }: { item: LancamentoCarteira }) { return <span className="block min-w-0 max-w-full break-words font-medium">{item.descricao}</span>; }
