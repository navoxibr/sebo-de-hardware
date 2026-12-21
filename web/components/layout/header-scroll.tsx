"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Casca do header fixo. Ao rolar, marca `data-compacto` e a linha de chips
 * recolhe (ver Header). Só o estado de rolagem é client; o conteúdo vem do servidor.
 */
export function HeaderScroll({ children }: { children: ReactNode }) {
  const [compacto, setCompacto] = useState(false);

  useEffect(() => {
    const aoRolar = () => {
      const rolagem = window.scrollY;
      setCompacto((atual) => rolagem > (atual ? 32 : 64));
    };
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  return (
    <header
      data-compacto={compacto ? "" : undefined}
      className="group/header sticky top-0 z-40 border-b border-transparent bg-background transition-[border-color] duration-(--dur-base) data-compacto:border-border"
    >
      {children}
    </header>
  );
}
