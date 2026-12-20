"use client";

import Link from "next/link";
import { BellOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CardProduto } from "@/components/produto/card-produto";
import { Button, buttonVariants } from "@/components/ui/button";
import { requisitarContaCliente } from "@/lib/api/conta/cliente";
import { adicionarCarrinhoCliente } from "@/lib/carrinho-cliente";
import { useConta } from "@/lib/conta-cliente";
import { useProdutos } from "@/hooks/use-produtos-carrinho";
import { useLoja } from "@/lib/carrinho";
import { produtoEstaDisponivel } from "@/lib/types";

export function ListaSalvos() {
  const salvos = useConta((s) => s.salvos);
  const carregado = useConta((s) => s.carregado);
  const carregandoConta = useConta((s) => s.carregando);
  const erroConta = useConta((s) => s.erro);
  const carregarConta = useConta((s) => s.carregar);
  const abrirMini = useLoja((s) => s.abrirMini);
  const noCarrinho = useLoja((s) => s.itens);
  const { produtos, carregando } = useProdutos(salvos);

  async function removerSalvo(slug: string) {
    try {
      const resposta = await requisitarContaCliente<{ salvos: string[] }>("/api/conta/salvos", {
        metodo: "POST",
        corpo: { slug, salvo: false },
      });
      useConta.setState({ salvos: resposta.salvos });
      toast.success("Peça removida dos salvos.");
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível atualizar seus salvos.");
    }
  }

  if (!carregado && carregandoConta) return <p role="status">Carregando peças salvas…</p>;
  if (erroConta) return <div className="flex flex-col items-start gap-3"><p role="alert">{erroConta}</p><Button variant="outline" onClick={() => void carregarConta()}>Tentar novamente</Button></div>;
  if (salvos.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">Nenhuma peça salva.</h2>
        <p>Toque em Salvar na página da peça para achar de novo depois.</p>
        <Link href="/busca?ordenar=recentes" className={buttonVariants({ size: "lg" })}>Ver o que chegou</Link>
      </div>
    );
  }
  if (carregando) return <p role="status">Carregando…</p>;
  return (
    <ul className="grid grid-cols-2 gap-3 xl:grid-cols-3">
      {produtos.map((p) => (
        <li key={p.slug} className="flex flex-col gap-2">
          <CardProduto produto={p} className="flex-1" />
          <div className="flex gap-2">
            {produtoEstaDisponivel(p.status) ? (
              <Button
                size="sm"
                className="flex-1"
                disabled={noCarrinho.includes(p.slug)}
                onClick={() => void adicionarCarrinhoCliente(p.slug).then(() => abrirMini(true)).catch((erro: unknown) => toast.error(erro instanceof Error ? erro.message : "Não foi possível adicionar essa peça."))}
              >
                {noCarrinho.includes(p.slug) ? "No carrinho" : "Adicionar"}
              </Button>
            ) : null}
            <Button size="sm" variant="outline" onClick={() => void removerSalvo(p.slug)} aria-label={`Tirar ${p.marca} ${p.modelo} dos salvos`}>
              <Trash2 aria-hidden /> Tirar
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ListaAlertas() {
  const alertas = useConta((s) => s.alertas);
  const carregado = useConta((s) => s.carregado);
  const carregandoConta = useConta((s) => s.carregando);
  const erroConta = useConta((s) => s.erro);
  const carregarConta = useConta((s) => s.carregar);
  const slugs = Object.keys(alertas);
  const { produtos, carregando } = useProdutos(slugs);

  async function cancelar(slug: string) {
    try {
      const resposta = await requisitarContaCliente<{ alertas: Record<string, string> }>(`/api/conta/alertas/${encodeURIComponent(slug)}`, { metodo: "DELETE" });
      useConta.setState({ alertas: resposta.alertas });
      toast.success("Aviso cancelado.");
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível cancelar o aviso.");
    }
  }

  if (!carregado && carregandoConta) return <p role="status">Carregando alertas…</p>;
  if (erroConta) return <div className="flex flex-col items-start gap-3"><p role="alert">{erroConta}</p><Button variant="outline" onClick={() => void carregarConta()}>Tentar novamente</Button></div>;
  if (slugs.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">Nenhum alerta ativo.</h2>
        <p className="max-w-[56ch]">Em uma peça vendida, toque em “Avise-me” e avisamos quando chegar outra igual.</p>
      </div>
    );
  }
  if (carregando) return <p role="status">Carregando…</p>;
  return (
    <ul className="flex flex-col gap-3">
      {produtos.map((p) => (
        <li key={p.slug} className="flex items-center gap-4 rounded-xl border border-border bg-papel p-4">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              <Link href={`/p/${p.slug}`} className="hover:underline">{p.marca} {p.modelo}</Link>
            </p>
            <p className="text-sm text-tinta-suave">Aviso para {alertas[p.slug]}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void cancelar(p.slug)}>
            <BellOff aria-hidden /> Cancelar aviso
          </Button>
        </li>
      ))}
    </ul>
  );
}
