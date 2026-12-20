"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function SairEquipe() {
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function sair() {
    setErro("");
    setEnviando(true);
    try {
      const resposta = await fetch("/api/equipe/sessao", { method: "DELETE" });
      if (!resposta.ok) throw new Error("Não foi possível encerrar a sessão. Atualize e tente novamente.");
      router.replace("/admin/entrar");
      router.refresh();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível encerrar a sessão.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="outline" size="sm" disabled={enviando} onClick={sair}>
        {enviando ? "Saindo…" : "Sair"}
      </Button>
      {erro ? <p role="alert" className="max-w-44 text-right text-xs text-destructive">{erro}</p> : null}
    </div>
  );
}
