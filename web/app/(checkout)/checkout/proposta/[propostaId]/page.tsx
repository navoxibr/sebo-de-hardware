import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutAcordado } from "@/components/mensagens/checkout-acordado";

export const metadata: Metadata = { title: "Compra por proposta", robots: { index: false } };

type Props = PageProps<"/checkout/proposta/[propostaId]">;

async function Conteudo({ params }: { params: Promise<{ propostaId: string }> }) {
  const { propostaId } = await params;
  return <CheckoutAcordado propostaId={propostaId} />;
}

export default function PaginaCheckoutProposta({ params }: Props) {
  return <Suspense fallback={<p role="status">Verificando a reserva…</p>}><Conteudo params={params} /></Suspense>;
}
