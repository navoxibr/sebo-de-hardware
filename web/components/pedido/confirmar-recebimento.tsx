"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Pedido } from "@/lib/api/checkout/contrato";
import { podeConfirmarRecebimento } from "@/lib/pedido";

export function ConfirmarRecebimento({ pedido, aoConfirmar }: { pedido: Pedido; aoConfirmar: (pedido: Pedido) => void }) {
  const [aberto, setAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  if (!podeConfirmarRecebimento(pedido)) return null;

  async function confirmar() {
    setEnviando(true);
    setErro(null);
    try {
      const resposta = await fetch(`/api/conta/pedidos/${encodeURIComponent(pedido.id)}/recebimento`, { method: "POST" });
      const dados = await resposta.json() as { pedido?: Pedido; erro?: string };
      if (!resposta.ok || !dados.pedido) throw new Error(dados.erro ?? "Não foi possível confirmar o recebimento agora.");
      aoConfirmar(dados.pedido);
      setAberto(false);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível confirmar o recebimento agora.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <Button type="button" onClick={() => { setErro(null); setAberto(true); }}>Confirmar recebimento</Button>
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar recebimento do pedido?</DialogTitle>
            <DialogDescription>Ao confirmar, o valor retido é liberado para o vendedor. Esta ação não pode ser desfeita.</DialogDescription>
          </DialogHeader>
          {pedido.demonstracao ? <p className="text-sm text-tinta-suave">Este pedido está em demonstração. Nenhum dinheiro será movimentado.</p> : null}
          {erro ? <p role="alert" className="text-sm text-destrutivo">{erro}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAberto(false)} disabled={enviando}>Voltar</Button>
            <Button type="button" onClick={confirmar} disabled={enviando}>{enviando ? "Confirmando…" : "Confirmar recebimento"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
