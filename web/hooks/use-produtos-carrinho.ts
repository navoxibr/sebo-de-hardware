"use client";

import { useEffect, useState } from "react";
import type { Produto } from "@/lib/types";

/** Busca os dados das peças a partir dos slugs salvos no navegador. */
export function useProdutos(slugs: string[]) {
  const [dados, setDados] = useState<Record<string, Produto | null>>({});
  const [falhou, setFalhou] = useState(false);
  const chave = slugs.join(",");

  useEffect(() => {
    const faltam = chave ? chave.split(",").filter((s) => !(s in dados)) : [];
    if (faltam.length === 0) return;
    let ativo = true;
    fetch(`/api/produtos?slugs=${encodeURIComponent(faltam.join(","))}`)
      .then((r) => r.json())
      .then((d: { produtos: Produto[] }) => {
        if (!ativo) return;
        setDados((atual) => {
          const novo = { ...atual };
          for (const s of faltam) novo[s] = d.produtos.find((p) => p.slug === s) ?? null;
          return novo;
        });
      })
      .catch(() => ativo && setFalhou(true));
    return () => {
      ativo = false;
    };
    // `dados` fica fora da lista de propósito: só buscamos o que ainda não temos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  const lista = slugs.map((s) => dados[s]).filter((p): p is Produto => !!p);
  const carregando = !falhou && slugs.some((s) => !(s in dados));
  return { produtos: lista, carregando, falhou, desconhecidos: slugs.filter((s) => dados[s] === null) };
}
