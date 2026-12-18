"use client";

import Link from "next/link";
import { CircleCheck, Clock, Copy } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { useHidratado } from "@/hooks/use-hidratado";
import { useLoja } from "@/lib/carrinho";
import { FRETES } from "@/lib/pedido";

const ORIGENS = ["Google", "Instagram", "TikTok", "YouTube", "Indicação de amigo", "Grupo ou fórum", "Outro"];

export function Obrigado({ id }: { id: string }) {
  const hidratado = useHidratado();
  const pedido = useLoja((s) => s.pedidos.find((p) => p.id === id));
  const [origem, setOrigem] = useState<string | null>(null);
  const [respondeu, setRespondeu] = useState(false);

  if (!hidratado) return <p role="status">Carregando…</p>;

  if (!pedido) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h1 className="text-h2">Não achamos esse pedido neste aparelho.</h1>
        <p className="max-w-[56ch]">Os pedidos ficam salvos no navegador onde a compra foi feita. Se foi em outro aparelho, abra por lá.</p>
        <Link href="/" className={buttonVariants({ size: "lg" })}>Voltar para o início</Link>
      </div>
    );
  }

  const codigoPix = `PIX-DEMO-${pedido.id}-${pedido.totais.total}`;
  const pix = pedido.pagamento === "pix" && pedido.status === "aguardando-pagamento";

  return (
    <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-2 text-sm text-tinta-suave">
            <CircleCheck aria-hidden className="size-5 text-sucesso" /> Pedido #{pedido.id}
          </p>
          <h1 className="text-h1">Obrigado, {pedido.contato.nome.split(" ")[0]}!</h1>
          <p className="max-w-[56ch]">
            {pix
              ? "Seu pedido foi criado. Falta pagar o Pix para garantir a peça."
              : pedido.pagamento === "cartao"
                ? "Pagamento aprovado. Vamos separar a peça e avisar quando ela sair."
                : "Boleto gerado. A peça é reservada depois da confirmação do pagamento."}
          </p>
        </div>

        {pix ? (
          <section aria-labelledby="pix" className="flex flex-col gap-4 rounded-[14px] border border-border bg-creme-escuro p-6 text-foreground">
            <h2 id="pix" className="text-h2">Pague com Pix</h2>
            <div className="flex flex-col items-start gap-5 sm:flex-row">
              <div className="rounded-xl bg-papel p-3">
                <QRCodeSVG value={codigoPix} size={160} title="QR code do Pix de demonstração" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <p className="flex items-center gap-2 text-sm"><Clock aria-hidden className="size-4" /> Pague em até 30 minutos.</p>
                <p className="text-sm break-all rounded-lg bg-papel p-3 font-mono">{codigoPix}</p>
                <Button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(codigoPix);
                      toast.success("Código copiado.");
                    } catch {
                      toast.error("Não deu para copiar. Selecione o código e copie.");
                    }
                  }}
                >
                  <Copy aria-hidden /> Copiar código
                </Button>
                <p className="text-sm">Pix de demonstração: nenhum valor é cobrado.</p>
              </div>
            </div>
          </section>
        ) : null}

        <section aria-labelledby="entrega" className="flex flex-col gap-2">
          <h2 id="entrega" className="text-h2">Entrega</h2>
          <p>{pedido.endereco}</p>
          <p className="text-sm text-tinta-suave">
            {FRETES[pedido.envio].nome} · {FRETES[pedido.envio].prazo}. Enviamos o código de rastreio para {pedido.contato.email}.
          </p>
        </section>

        {respondeu ? (
          <p className="rounded-xl bg-sucesso-fundo p-4 font-medium text-sucesso">Valeu pela resposta!</p>
        ) : (
          <section aria-labelledby="origem" className="flex flex-col gap-3 rounded-xl border border-border bg-papel p-5">
            <h2 id="origem" className="text-lg font-semibold">Como você conheceu a gente?</h2>
            <div role="group" aria-labelledby="origem" className="flex flex-wrap gap-2">
              {ORIGENS.map((o) => (
                <Button key={o} type="button" size="sm" variant={origem === o ? "default" : "outline"} aria-pressed={origem === o} onClick={() => setOrigem(o)}>
                  {o}
                </Button>
              ))}
            </div>
            <Button className="self-start" disabled={!origem} onClick={() => setRespondeu(true)}>Enviar resposta</Button>
          </section>
        )}

        <div className="flex flex-wrap gap-3">
          <Link href="/busca?ordenar=recentes" className={buttonVariants({ size: "lg" })}>Continuar comprando</Link>
          <Link href="/conta/pedidos" className={buttonVariants({ size: "lg", variant: "outline" })}>Ver meus pedidos</Link>
        </div>
      </div>

      <aside aria-label="Resumo do pedido" className="h-fit rounded-bloco border border-border bg-papel p-6">
        <h2 className="font-sans! text-lg font-semibold">Resumo</h2>
        <ul className="mt-4 flex flex-col gap-2">
          {pedido.itens.map((i) => (
            <li key={i.slug} className="flex justify-between gap-3 text-sm"><span>{i.nome}</span></li>
          ))}
        </ul>
        <dl className="mt-5 flex flex-col gap-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between"><dt>Peças</dt><dd className="tabular-nums">{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(pedido.totais.subtotal / 100)}</dd></div>
          <div className="flex justify-between"><dt>Frete</dt><dd className="tabular-nums">{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(pedido.totais.frete / 100)}</dd></div>
          {pedido.totais.desconto > 0 ? <div className="flex justify-between text-sucesso"><dt>Cupom</dt><dd className="tabular-nums">−{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(pedido.totais.desconto / 100)}</dd></div> : null}
          <div className="flex items-baseline justify-between border-t border-border pt-3 text-base font-semibold"><dt>Total</dt><dd className="font-display text-2xl font-extrabold tabular-nums">{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(pedido.totais.total / 100)}</dd></div>
        </dl>
      </aside>
    </div>
  );
}
