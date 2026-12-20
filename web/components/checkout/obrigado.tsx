"use client";

import Link from "next/link";
import { CircleCheck, Clock, Copy, Download, RefreshCw } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Pedido } from "@/lib/api/checkout/contrato";
import { formatarPreco } from "@/lib/format";

const ORIGENS = ["Google", "Instagram", "TikTok", "YouTube", "Indicação de amigo", "Grupo ou fórum", "Outro"];

async function lerPedido(id: string): Promise<Pedido> {
  const resposta = await fetch(`/api/pedidos/${encodeURIComponent(id)}`, { cache: "no-store" });
  const dados = await resposta.json() as Pedido & { erro?: string };
  if (!resposta.ok) throw new Error(dados.erro ?? "Não foi possível carregar o pedido.");
  return dados;
}

function duracao(segundos: number) {
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  const resto = segundos % 60;
  return `${String(horas).padStart(2, "0")}:${String(minutos).padStart(2, "0")}:${String(resto).padStart(2, "0")}`;
}

export function Obrigado({ id }: { id: string }) {
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [origem, setOrigem] = useState<string | null>(null);
  const [respondeu, setRespondeu] = useState(false);
  const [agora, setAgora] = useState(0);
  const [regenerando, setRegenerando] = useState(false);

  useEffect(() => {
    let ativo = true;
    void lerPedido(id).then((resultado) => ativo && setPedido(resultado)).catch((falha: unknown) => ativo && setErro(falha instanceof Error ? falha.message : "Não foi possível carregar o pedido."));
    return () => { ativo = false; };
  }, [id]);

  const formaPagamento = pedido?.pagamento;
  const statusPagamento = pedido?.statusPagamento;

  useEffect(() => {
    if (formaPagamento !== "pix" || statusPagamento !== "aguardando") return;
    let timer: number | undefined;
    let ativo = true;
    const parar = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    };
    const consultar = async () => {
      parar();
      if (!ativo || document.hidden) return;
      try {
        const atualizado = await lerPedido(id);
        if (!ativo) return;
        setPedido(atualizado);
        if (atualizado.statusPagamento === "aguardando" && !document.hidden) timer = window.setTimeout(() => void consultar(), 5000);
      } catch {
        if (ativo && !document.hidden) timer = window.setTimeout(() => void consultar(), 5000);
      }
    };
    const visibilidade = () => {
      if (document.hidden) parar();
      else void consultar();
    };
    timer = window.setTimeout(() => void consultar(), 5000);
    document.addEventListener("visibilitychange", visibilidade);
    return () => {
      ativo = false;
      parar();
      document.removeEventListener("visibilitychange", visibilidade);
    };
  }, [id, formaPagamento, statusPagamento]);

  useEffect(() => {
    if (formaPagamento !== "pix" || statusPagamento !== "aguardando") return;
    let timer: number | undefined;
    const atualizar = () => {
      if (timer !== undefined) window.clearInterval(timer);
      timer = undefined;
      if (!document.hidden) {
        setAgora(Date.now());
        timer = window.setInterval(() => setAgora(Date.now()), 1000);
      }
    };
    atualizar();
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      if (timer !== undefined) window.clearInterval(timer);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [formaPagamento, statusPagamento]);

  async function copiarPix() {
    if (!pedido?.pix) return;
    try {
      await navigator.clipboard.writeText(pedido.pix.copiaECola);
      toast.success("Código Pix copiado.");
    } catch {
      toast.error("Não deu para copiar. Selecione o código e copie.");
    }
  }

  async function gerarOutroPix() {
    setRegenerando(true);
    try {
      const resposta = await fetch(`/api/pedidos/${encodeURIComponent(id)}/pix`, { method: "POST", headers: { accept: "application/json" } });
      const dados = await resposta.json() as Pedido & { erro?: string };
      if (!resposta.ok) throw new Error(dados.erro ?? "Não foi possível gerar outro Pix.");
      setPedido(dados);
      setAgora(Date.now());
      toast.success("Geramos outro Pix para este pedido.");
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : "Não foi possível gerar outro Pix.");
    } finally {
      setRegenerando(false);
    }
  }

  if (erro) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h1 className="text-h2">Não conseguimos abrir o pedido.</h1>
        <p>{erro}</p>
        <Link href="/conta/pedidos" className={buttonVariants({ size: "lg" })}>Ver meus pedidos</Link>
      </div>
    );
  }
  if (!pedido) return <p role="status">Carregando pedido…</p>;

  const segundosPix = pedido.pix ? Math.max(0, Math.ceil((Date.parse(pedido.pix.expiraEm) - agora) / 1000)) : 0;
  const pixPendente = pedido.pagamento === "pix" && pedido.statusPagamento === "aguardando" && segundosPix > 0;
  const vencimentoPix = pedido.pix && Number.isFinite(Date.parse(pedido.pix.expiraEm))
    ? new Date(pedido.pix.expiraEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })
    : null;

  return (
    <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-2 text-sm text-tinta-suave"><CircleCheck aria-hidden className="size-5 text-sucesso" /> Pedido #{pedido.id}</p>
          <h1 className="text-h1">{pedido.nome ? `Obrigado, ${pedido.nome.split(" ")[0]}!` : "Obrigado!"}</h1>
          <p className="max-w-[56ch]">
            {pedido.statusPagamento === "pago"
              ? "Pagamento confirmado. Vamos atualizar o andamento do pedido na sua conta."
              : pedido.statusPagamento === "expirado"
                ? "Este Pix venceu. Gere outro código para continuar com o pedido."
                : pedido.pagamento === "pix"
                  ? "Seu pedido foi criado. Pague o Pix no prazo para confirmar a compra."
                  : "Seu pedido foi criado. O envio segue depois da confirmação do pagamento."}
          </p>
        </div>

        {pedido.pagamento === "pix" && pedido.pix ? (
          <section aria-labelledby="pix" className="flex flex-col gap-4 rounded-[14px] border border-border bg-creme-escuro p-6 text-foreground">
            <h2 id="pix" className="text-h2">{pedido.statusPagamento === "pago" ? "Pix confirmado" : "Pague com Pix"}</h2>
            {pixPendente ? (
              <div className="flex flex-col items-start gap-5 sm:flex-row">
                <div className="rounded-xl bg-papel p-3"><QRCodeSVG value={pedido.pix.qrCode} size={160} title="QR code do Pix" /></div>
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                  <p aria-live="off" className="flex items-center gap-2 text-sm"><Clock aria-hidden className="size-4" /> Pague em até {duracao(segundosPix)}.</p>
                  {vencimentoPix ? <p className="text-sm text-tinta-suave">Vence em {vencimentoPix} (horário local).</p> : null}
                  <p className="break-all rounded-lg bg-papel p-3 text-sm font-mono">{pedido.pix.copiaECola}</p>
                  <Button onClick={() => void copiarPix()}><Copy aria-hidden /> Copiar código</Button>
                  {pedido.demonstracao ? <p className="text-sm">Pix de demonstração. Nenhum valor será cobrado.</p> : null}
                </div>
              </div>
            ) : pedido.statusPagamento === "pago" ? (
              <p role="status">O pagamento foi confirmado pela API.</p>
            ) : (
              <div className="flex flex-col items-start gap-3">
                <p>O código anterior venceu. Gere outro Pix para atualizar o QR e o copia-e-cola.</p>
                <Button disabled={regenerando} onClick={() => void gerarOutroPix()}>
                  {regenerando ? <><RefreshCw aria-hidden className="animate-spin" /> Gerando…</> : <><RefreshCw aria-hidden /> Gerar outro Pix</>}
                </Button>
              </div>
            )}
          </section>
        ) : null}

        {pedido.pagamento === "boleto" && pedido.boleto ? (
          <section aria-labelledby="boleto" className="flex flex-col gap-3 rounded-[14px] border border-border bg-creme-escuro p-6">
            <h2 id="boleto" className="text-h2">Boleto</h2>
            <p>Vencimento: {new Date(pedido.boleto.venceEm).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>
            <p className="break-all rounded-lg bg-papel p-3 text-sm font-mono">{pedido.boleto.linhaDigitavel}</p>
            <a href={pedido.boleto.pdfUrl} className={buttonVariants({ size: "lg" })}><Download aria-hidden /> Baixar boleto em PDF</a>
            {pedido.demonstracao ? <p className="text-sm">Boleto de demonstração. Não pague este documento.</p> : null}
          </section>
        ) : null}

        <section aria-labelledby="entrega" className="flex flex-col gap-2">
          <h2 id="entrega" className="text-h2">Entrega</h2>
          <p>{pedido.endereco.rua}, {pedido.endereco.numero}{pedido.endereco.complemento ? `, ${pedido.endereco.complemento}` : ""} · {pedido.endereco.bairro}, {pedido.endereco.cidade}/{pedido.endereco.uf} · CEP {pedido.endereco.cep}</p>
          <p className="text-sm text-tinta-suave">A confirmação do pedido e as atualizações de entrega serão enviadas para {pedido.email}.</p>
          <ul className="mt-2 flex flex-col gap-2 text-sm">
            {pedido.grupos.map((grupo) => (
              <li key={grupo.id} className="rounded-xl border border-border bg-papel p-3">
                <p className="font-semibold">{grupo.vendedorNome}</p>
                <p>{grupo.itens.length} {grupo.itens.length === 1 ? "peça" : "peças"} · {grupo.prazoFrete} · {formatarPreco(grupo.frete)}</p>
              </li>
            ))}
          </ul>
        </section>

        {respondeu ? (
          <p className="rounded-xl bg-sucesso-fundo p-4 font-medium text-sucesso">Valeu pela resposta!</p>
        ) : (
          <section aria-labelledby="origem" className="flex flex-col gap-3 rounded-xl border border-border bg-papel p-5">
            <h2 id="origem" className="text-lg font-semibold">Como você conheceu a gente?</h2>
            <div role="group" aria-labelledby="origem" className="flex flex-wrap gap-2">
              {ORIGENS.map((item) => <Button key={item} type="button" size="sm" variant={origem === item ? "default" : "outline"} aria-pressed={origem === item} onClick={() => setOrigem(item)}>{item}</Button>)}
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
        {pedido.grupos.map((grupo) => (
          <section key={grupo.id} className="mt-4 border-b border-border pb-3 last:border-0">
            <h3 className="text-sm font-semibold">{grupo.vendedorNome}</h3>
            <ul className="mt-2 flex flex-col gap-2">
              {grupo.itens.map((item) => <li key={item.slug} className="flex justify-between gap-3 text-sm"><span>{item.nome}</span><span className="shrink-0 tabular-nums">{formatarPreco(item.valor)}</span></li>)}
            </ul>
          </section>
        ))}
        <dl className="mt-5 flex flex-col gap-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between"><dt>Peças</dt><dd className="tabular-nums">{formatarPreco(pedido.totais.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Frete</dt><dd className="tabular-nums">{pedido.totais.frete === null ? "—" : formatarPreco(pedido.totais.frete)}</dd></div>
          {pedido.totais.desconto > 0 ? <div className="flex justify-between text-sucesso"><dt>Descontos</dt><dd className="tabular-nums">−{formatarPreco(pedido.totais.desconto)}</dd></div> : null}
          <div className="flex items-baseline justify-between border-t border-border pt-3 text-base font-semibold"><dt>Total</dt><dd className="font-display text-2xl font-extrabold tabular-nums">{formatarPreco(pedido.totais.total ?? 0)}</dd></div>
        </dl>
      </aside>
    </div>
  );
}
