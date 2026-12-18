"use client";

import { useSyncExternalStore } from "react";
import { useLoja } from "@/lib/carrinho";

/** true quando o estado salvo no navegador já foi lido (evita piscar "vazio"). */
export function useHidratado() {
  return useSyncExternalStore(
    (cb) => useLoja.persist.onFinishHydration(cb),
    () => useLoja.persist.hasHydrated(),
    () => false,
  );
}
