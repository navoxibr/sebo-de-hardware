"use client";

import Link from "next/link";
import { BellOff, Trash2 } from "lucide-react";
import { CardProduto } from "@/components/produto/card-produto";
import { Button, buttonVariants } from "@/components/ui/button";
import { useProdutos } from "@/hooks/use-produtos-carrinho";
import { useLoja } from "@/lib/carrinho";
import { produtoEstaDisponivel } from "@/lib/types";

export function ListaSalvos() {
  const salvos = useLoja((s) => s.salvos);
  const alternar = useLoja((s) => s.alternarSalvo);
  const adicionar = useLoja((s) => s.adicionar);
  const abrirMini = useLoja((s) => s.abrirMini);
  const noCarrinho = useLoja((s) => s.itens);
  const { produtos, carregando } = useProdutos(salvos);

  if (salvos.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">Nenhuma peça salva.</h2>
        <p>Toque em Salvar na página da peça para achar de novo depois.</p>
        <Link href="/busca?ordenar=recentes" className={buttonVariants({ size: "lg" })}>Ver o que chegou</Link>
      </div>
    );
  }
  if (carregando) return <p role="status">Carregando…</p>;
  return (
    <ul className="grid grid-cols-2 gap-3 xl:grid-cols-3">
      {produtos.map((p) => (
        <li key={p.slug} className="flex flex-col gap-2">
          <CardProduto produto={p} className="flex-1" />
          <div className="flex gap-2">
            {produtoEstaDisponivel(p.status) ? (
              <Button
                size="sm"
                className="flex-1"
                disabled={noCarrinho.includes(p.slug)}
                onClick={() => {
                  adicionar(p.slug);
                  abrirMini(true);
                }}
              >
                {noCarrinho.includes(p.slug) ? "No carrinho" : "Adicionar"}
              </Button>
            ) : null}
            <Button size="sm" variant="outline" onClick={() => alternar(p.slug)} aria-label={`Tirar ${p.marca} ${p.modelo} dos salvos`}>
              <Trash2 aria-hidden /> Tirar
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ListaAlertas() {
  const alertas = useLoja((s) => s.alertas);
  const slugs = Object.keys(alertas);
  const { produtos, carregando } = useProdutos(slugs);

  function cancelar(slug: string) {
    useLoja.setState((s) => {
      const novo = { ...s.alertas };
      delete novo[slug];
      return { alertas: novo };
    });
  }

  if (slugs.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">Nenhum alerta ativo.</h2>
        <p className="max-w-[56ch]">Em uma peça vendida, toque em “Avise-me” e avisamos quando chegar outra igual.</p>
      </div>
    );
  }
  if (carregando) return <p role="status">Carregando…</p>;
  return (
    <ul className="flex flex-col gap-3">
      {produtos.map((p) => (
        <li key={p.slug} className="flex items-center gap-4 rounded-xl border border-border bg-papel p-4">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              <Link href={`/p/${p.slug}`} className="hover:underline">{p.marca} {p.modelo}</Link>
            </p>
            <p className="text-sm text-tinta-suave">Aviso para {alertas[p.slug]}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => cancelar(p.slug)}>
            <BellOff aria-hidden /> Cancelar aviso
          </Button>
        </li>
      ))}
    </ul>
  );
}
