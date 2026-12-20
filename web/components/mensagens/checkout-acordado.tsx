"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CircleAlert, CircleCheck, LockKeyhole, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ContagemProposta } from "@/components/proposta/contagem-proposta";
import { carregarCheckoutProposta, comprarProposta } from "@/lib/api/mensagens/cliente";
import type { CheckoutProposta, ResultadoCompraProposta } from "@/lib/api/mensagens/contrato";
import { formatarPreco } from "@/lib/format";

export function CheckoutAcordado({ propostaId }: { propostaId: string }) {
  const [checkout, setCheckout] = useState<CheckoutProposta | null>(null);
  const [compra, setCompra] = useState<ResultadoCompraProposta | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setCheckout(await carregarCheckoutProposta(propostaId));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível abrir este acordo.");
    } finally {
      setCarregando(false);
    }
  }, [propostaId]);

  useEffect(() => {
    const tarefa = window.setTimeout(() => void carregar(), 0);
    return () => window.clearTimeout(tarefa);
  }, [carregar]);

  async function confirmar() {
    setEnviando(true);
    setErro(null);
    try {
      setCompra(await comprarProposta(propostaId));
      setCheckout((anterior) => anterior ? { ...anterior, status: "comprada" } : anterior);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível concluir esta compra.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby="checkout-acordado-titulo" className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-tinta-suave">Compra por proposta aceita</p>
          <h1 id="checkout-acordado-titulo" className="mt-1 text-h1">Finalizar compra</h1>
        </div>
        <Badge variant="outline"><LockKeyhole aria-hidden /> Compra protegida</Badge>
      </div>

      {carregando ? <p className="mt-6 rounded-md border border-border p-4 text-sm" role="status">Verificando a reserva…</p> : null}
      {erro ? (
        <div className="mt-6 rounded-md border border-destructive/40 bg-creme p-4" role="alert">
          <p className="flex gap-2 text-sm"><CircleAlert aria-hidden className="size-4 shrink-0" /> {erro}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={() => void carregar()}><RefreshCw aria-hidden /> Tentar novamente</Button>
        </div>
      ) : null}
      {!carregando && checkout ? (
        <div className="mt-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-4">
            {checkout.imagem ? <Image src={checkout.imagem} alt={checkout.titulo} width={88} height={88} className="size-20 rounded-md object-cover" /> : null}
            <div className="min-w-0 flex-1">
              <h2 className="break-words font-semibold">{checkout.titulo}</h2>
              <p className="mt-1 text-sm text-tinta-suave">Valor combinado</p>
              <p className="font-display text-2xl font-semibold tabular-nums">{formatarPreco(checkout.valorCentavos)}</p>
            </div>
          </div>
          {checkout.status === "disponivel" ? (
            <p className="flex flex-wrap items-center gap-2 rounded-md bg-superficie-alt p-3 text-sm">
              <CircleCheck aria-hidden className="size-4 text-sucesso" />
              <ContagemProposta prazo={checkout.reservaExpiraEm} rotulo="Reserva válida por" />
            </p>
          ) : null}
          {checkout.status === "expirada" ? <p className="rounded-md border border-border p-4 text-sm" role="status">A reserva venceu. Volte à conversa para conferir as opções atuais.</p> : null}
          {checkout.status === "comprada" || compra ? (
            <div className="rounded-md border border-sucesso/40 bg-sucesso-fundo p-4" role="status">
              <p className="font-semibold">Compra de demonstração registrada</p>
              <p className="mt-1 text-sm">Nenhum pagamento foi processado. Pedido: {compra?.pedidoId ?? checkout.pedidoId}</p>
            </div>
          ) : null}
          {checkout.status === "disponivel" && !compra ? (
            <>
              <p className="text-sm text-tinta-suave">A confirmação usa o preço acordado na proposta. Esta visualização é uma demonstração local e não processa pagamento.</p>
              <Button className="min-h-11 w-full sm:w-auto" disabled={enviando} onClick={() => void confirmar()}>
                {enviando ? "Confirmando…" : `Confirmar compra por ${formatarPreco(checkout.valorCentavos)}`}
              </Button>
            </>
          ) : null}
          <Link href="/conta/mensagens" className="w-fit text-sm font-medium text-petroleo underline underline-offset-4">Voltar às mensagens</Link>
        </div>
      ) : null}
    </section>
  );
}
