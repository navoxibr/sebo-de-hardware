"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Heart, Share2, ShieldCheck, Truck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AviseMe } from "./avise-me";
import { Frete } from "./frete";
import { ComparaNovo } from "@/components/marca/compara-novo";
import { Preco } from "@/components/marca/preco";
import { ComparaReferencia } from "@/components/produto/compara-referencia";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { requisitarContaCliente } from "@/lib/api/conta/cliente";
import { adicionarCarrinhoCliente, ErroCarrinhoCliente } from "@/lib/carrinho-cliente";
import { useLoja } from "@/lib/carrinho";
import { useConta } from "@/lib/conta-cliente";
import { formatarPreco } from "@/lib/format";
import { FUNCIONALIDADES } from "@/lib/config";
import { produtoEstaDisponivel, type Produto, type ReferenciaModelo } from "@/lib/types";

type Fase = "parado" | "pendente" | "feito";

export function BlocoCompra({ produto, prazoContestacaoDias, referencia }: {
  produto: Produto;
  prazoContestacaoDias: number;
  referencia?: ReferenciaModelo | null;
}) {
  const router = useRouter();
  const [fase, setFase] = useState<Fase>("parado");
  const noCarrinho = useLoja((s) => s.itens.includes(produto.slug));
  const salvo = useConta((s) => s.salvos.includes(produto.slug));
  const usuarioConta = useConta((s) => s.usuario);
  const contaCarregada = useConta((s) => s.carregado);
  const abrirMini = useLoja((s) => s.abrirMini);
  const [salvando, setSalvando] = useState(false);
  const [comprandoDireto, setComprandoDireto] = useState(false);
  const indisponivel = !produtoEstaDisponivel(produto.status);
  const reservado = produto.status === "reservado";

  async function aoAdicionar() {
    if (fase === "pendente") return;
    setFase("pendente");
    try {
      await adicionarCarrinhoCliente(produto.slug);
      setFase("feito");
      abrirMini(true);
      setTimeout(() => setFase("parado"), 2000);
    } catch (erro) {
      setFase("parado");
      toast.error(erro instanceof ErroCarrinhoCliente ? erro.message : "Não foi possível adicionar essa peça.");
    }
  }

  async function aoComprarAgora() {
    if (fase === "pendente" || comprandoDireto) return;
    setComprandoDireto(true);
    try {
      const resposta = await fetch("/api/checkout/compra-direta", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ slug: produto.slug }),
      });
      const dados = await resposta.json() as { erro?: string };
      if (!resposta.ok) throw new Error(dados.erro ?? "Não foi possível preparar o checkout.");
      router.push("/checkout/direto");
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível preparar o checkout.");
    } finally {
      setComprandoDireto(false);
    }
  }

  async function aoCompartilhar() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${produto.marca} ${produto.modelo}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado.");
    } catch {
      /* compartilhamento cancelado pelo usuário */
    }
  }

  async function aoAlternarSalvo() {
    if (!usuarioConta) {
      router.push(`/entrar?volta=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setSalvando(true);
    try {
      const resposta = await requisitarContaCliente<{ salvos: string[] }>("/api/conta/salvos", {
        metodo: "POST",
        corpo: { slug: produto.slug, salvo: !salvo },
      });
      useConta.setState({ salvos: resposta.salvos });
      toast.success(salvo ? "Peça removida dos salvos." : "Peça salva na sua conta.");
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível atualizar seus salvos.");
    } finally {
      setSalvando(false);
    }
  }

  const botaoAdicionar =
    noCarrinho && fase === "parado" ? (
      <Link href="/carrinho" className={buttonVariants({ size: "lg", variant: "default", className: "flex-1" })}>
        <Check aria-hidden /> Ver no carrinho
      </Link>
    ) : (
      <Button size="lg" className="flex-1" disabled={fase === "pendente"} onClick={() => void aoAdicionar()}>
        {fase === "pendente" ? (
          <>
            <Spinner data-icon="inline-start" /> Adicionando…
          </>
        ) : fase === "feito" ? (
          <>
            <Check aria-hidden /> Adicionada
          </>
        ) : (
          "Adicionar ao carrinho"
        )}
      </Button>
    );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Preco produto={produto} tamanho="lg" />
        <ComparaNovo produto={produto} />
        <ComparaReferencia produto={produto} referencia={referencia} />
      </div>

      {indisponivel ? (
        <div className="flex flex-col gap-3">
          <p className="rounded-xl bg-foreground p-4 text-sm font-medium text-background">
            {reservado
              ? "Essa peça está reservada e não pode ser comprada agora."
              : "Essa peça já foi vendida. Cada peça é única, mas outras iguais podem chegar."}
          </p>
          <AviseMe slug={produto.slug} modelo={`${produto.marca} ${produto.modelo}`} />
        </div>
      ) : (
        <>
          <div className="hidden gap-3 md:flex">
            {botaoAdicionar}
            <Button size="lg" variant="outline" className="flex-1" disabled={fase === "pendente" || comprandoDireto} onClick={() => void aoComprarAgora()}>
              {comprandoDireto ? <><Spinner data-icon="inline-start" /> Preparando…</> : "Comprar agora"}
            </Button>
          </div>
          <p className="text-sm text-tinta-suave">Peça única: ela não fica reservada no carrinho.</p>
          <div className="md:hidden">
            <Button size="lg" variant="outline" className="w-full" disabled={fase === "pendente" || comprandoDireto} onClick={() => void aoComprarAgora()}>
              {comprandoDireto ? <><Spinner data-icon="inline-start" /> Preparando…</> : "Comprar agora"}
            </Button>
            <p className="mt-2 text-sm text-tinta-suave">Vai ao checkout só com esta peça. Seu carrinho continua igual.</p>
          </div>
          {FUNCIONALIDADES.chatVendedor && produto.vendedor?.id ? (
            <Link
              className={buttonVariants({ variant: "outline", size: "lg", className: "w-full md:w-fit" })}
              href={`/conta/mensagens?anuncio=${encodeURIComponent(produto.id)}`}
            >
              Perguntar ao vendedor
            </Link>
          ) : null}
          {FUNCIONALIDADES.propostas && produto.aceitaProposta ? (
            <Link
              className={buttonVariants({ variant: "outline", size: "lg", className: "w-full md:w-fit" })}
              href={`/conta/mensagens?anuncio=${encodeURIComponent(produto.id)}&acao=proposta`}
            >
              Fazer proposta
            </Link>
          ) : null}
        </>
      )}

      <Frete slug={produto.slug} />

      <ul className="flex flex-col gap-2 text-sm">
        <li className="flex items-center gap-2">
          <ShieldCheck aria-hidden className="size-4 text-sucesso" />
          <div className="flex min-w-0 flex-col">
            <Link href="/compra-protegida" className="w-fit underline underline-offset-4">Compra protegida: conteste em até {prazoContestacaoDias} dias do recebimento</Link>
            <span className="text-tinta-suave">O pagamento fica retido até você confirmar o recebimento.</span>
          </div>
        </li>
        <li className="flex items-center gap-2">
          <Truck aria-hidden className="size-4 text-sucesso" />
          Envio para todo o Brasil
        </li>
      </ul>

      <div className="flex gap-2">
        <Button variant="outline" size="sm" aria-pressed={salvo} disabled={!contaCarregada || salvando} onClick={() => void aoAlternarSalvo()}>
          <Heart aria-hidden className={salvo ? "fill-current text-destructive" : ""} />
          {salvando ? "Salvando…" : salvo ? "Salva" : usuarioConta ? "Salvar" : "Entre para salvar"}
        </Button>
        <Button variant="outline" size="sm" onClick={aoCompartilhar}>
          <Share2 aria-hidden /> Compartilhar
        </Button>
      </div>

      {/* Barra de compra fixa no mobile */}
      {indisponivel ? null : (
        <div className="fixed inset-x-0 bottom-[3.75rem] z-30 flex items-center gap-3 border-t border-border bg-papel px-4 py-3 md:hidden">
          <div className="min-w-0">
            <p className="font-display text-2xl leading-none font-extrabold tabular-nums">{formatarPreco(produto.precoPix)}</p>
            <p className="text-xs">no Pix</p>
          </div>
          {botaoAdicionar}
        </div>
      )}
    </div>
  );
}
