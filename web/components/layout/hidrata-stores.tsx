"use client";

import { useEffect } from "react";
import { useLoja } from "@/lib/carrinho";

/** Reidrata o estado salvo no navegador depois da montagem (evita erro de hidratação). */
export function HidrataStores() {
  useEffect(() => {
    void useLoja.persist.rehydrate();
  }, []);
  return null;
}
