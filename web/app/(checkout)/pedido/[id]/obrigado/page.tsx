import type { Metadata } from "next";
import { Suspense } from "react";
import { Obrigado } from "@/components/checkout/obrigado";

export const metadata: Metadata = { title: "Pedido confirmado", robots: { index: false } };

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Obrigado id={id} />;
}

export default function PaginaObrigado({ params }: PageProps<"/pedido/[id]/obrigado">) {
  return (
    <Suspense fallback={<p role="status">Carregando…</p>}>
      <Conteudo params={params} />
    </Suspense>
  );
}
