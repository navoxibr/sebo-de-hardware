"use client";

import { useEffect } from "react";
import { useLoja } from "@/lib/carrinho";
import { sincronizarCarrinhoCliente } from "@/lib/carrinho-cliente";

/** Reidrata o estado salvo no navegador depois da montagem (evita erro de hidratação). */
export function HidrataStores() {
  useEffect(() => {
    void Promise.resolve(useLoja.persist.rehydrate()).then(() => sincronizarCarrinhoCliente()).catch(() => undefined);
  }, []);
  return null;
}
