"use client";

import { useEffect, useState } from "react";

function formatarRestante(milisegundos: number): string {
  const totalSegundos = Math.max(0, Math.floor(milisegundos / 1000));
  const dias = Math.floor(totalSegundos / 86_400);
  const horas = Math.floor((totalSegundos % 86_400) / 3600);
  const minutos = Math.floor((totalSegundos % 3600) / 60);
  const segundos = totalSegundos % 60;
  if (dias) return `${dias} d ${horas} h`;
  if (horas) return `${horas} h ${minutos.toString().padStart(2, "0")} min`;
  return `${minutos} min ${segundos.toString().padStart(2, "0")} s`;
}

export function ContagemProposta({ prazo, rotulo }: { prazo: string; rotulo: string }) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const atualizar = () => setAgora(Date.now());
    const temporizador = window.setInterval(atualizar, 1000);
    window.addEventListener("focus", atualizar);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      window.clearInterval(temporizador);
      window.removeEventListener("focus", atualizar);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, []);
  const restante = Date.parse(prazo) - agora;
  return (
    <span role="timer" aria-label={restante > 0 ? `${rotulo}: ${formatarRestante(restante)}` : `${rotulo}: encerrada`}>
      {restante > 0 ? `${rotulo}: ${formatarRestante(restante)}` : `${rotulo} encerrada`}
    </span>
  );
}
