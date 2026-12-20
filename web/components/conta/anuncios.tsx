"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requisitarContaCliente } from "@/lib/api/conta/cliente";

type AnuncioConta = { id: string; modelo: string; condicao: string; status: string; propostas: number; atualizadoEm: string };
type Resposta = { dadosDemonstracao: boolean; anuncios: AnuncioConta[] };

export function AnunciosConta() {
  const [dados, setDados] = useState<Resposta | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    let ativo = true;
    void requisitarContaCliente<Resposta>("/api/conta/anuncios").then((resposta) => { if (ativo) setDados(resposta); }).catch((falha: unknown) => { if (ativo) setErro(falha instanceof Error ? falha.message : "Não foi possível carregar seus anúncios."); });
    return () => { ativo = false; };
  }, []);
  return <section className="flex flex-col gap-6" aria-labelledby="titulo-anuncios">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><h2 id="titulo-anuncios" className="text-h2">Meus anúncios</h2><p className="mt-2 max-w-[55ch] text-sm text-tinta-suave">Acompanhe a revisão e as propostas recebidas.</p></div>
      <Button render={<Link href="/vender/anunciar" />}>Novo anúncio</Button>
    </header>
    {dados?.dadosDemonstracao ? <p role="note" className="rounded-lg border border-border bg-papel-escuro p-3 text-sm">Exemplos do modo de demonstração. Nenhum anúncio foi salvo na API.</p> : null}
    {!dados && !erro ? <p role="status" className="text-sm text-tinta-suave">Carregando anúncios…</p> : null}
    {erro ? <p role="alert" className="rounded-lg border border-border p-4 text-sm">{erro}</p> : null}
    {dados?.anuncios.length ? <ul className="divide-y divide-border border-y border-border">{dados.anuncios.map((anuncio) => <li key={anuncio.id} className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div className="min-w-0"><h3 className="break-words font-semibold">{anuncio.modelo}</h3><p className="mt-1 text-sm text-tinta-suave">Condição: {anuncio.condicao} · Atualizado em {new Date(`${anuncio.atualizadoEm}T12:00:00`).toLocaleDateString("pt-BR")}</p></div><div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm"><span className="break-words rounded-full border border-border px-3 py-1">{anuncio.status}</span><span>{anuncio.propostas} {anuncio.propostas === 1 ? "proposta" : "propostas"}</span></div></li>)}</ul> : null}
    {dados && !dados.anuncios.length ? <p className="rounded-xl border border-dashed border-border p-6 text-sm text-tinta-suave">Você ainda não tem anúncios.</p> : null}
    <p className="text-sm text-tinta-suave">As ações de edição, pausa e resposta às propostas chegam na próxima etapa do portal do vendedor.</p>
  </section>;
}
