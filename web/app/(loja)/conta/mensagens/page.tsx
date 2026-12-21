import type { Metadata } from "next";
import { Suspense } from "react";
import { Mensagens } from "@/components/mensagens/mensagens";

export const metadata: Metadata = { title: "Mensagens", robots: { index: false } };

async function Conteudo({ searchParams }: { searchParams: Promise<{ anuncio?: string | string[]; conversa?: string | string[]; acao?: string | string[] }> }) {
  const parametros = await searchParams;
  const anuncio = typeof parametros.anuncio === "string" ? parametros.anuncio : undefined;
  const conversa = typeof parametros.conversa === "string" ? parametros.conversa : undefined;
  const abrirPropostaAoCarregar = parametros.acao === "proposta";
  return <Mensagens anuncioId={anuncio} conversaId={conversa} abrirPropostaAoCarregar={abrirPropostaAoCarregar} />;
}

export default function PaginaMensagens({ searchParams }: PageProps<"/conta/mensagens">) {
  return <Suspense fallback={<p role="status" className="flex min-h-[55rem] items-start rounded-md border border-border p-4 text-sm md:min-h-[47rem]">Carregando conversas…</p>}><Conteudo searchParams={searchParams} /></Suspense>;
}
