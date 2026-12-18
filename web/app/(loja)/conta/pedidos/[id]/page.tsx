import type { Metadata } from "next";
import { Suspense } from "react";
import { DetalhePedido } from "@/components/conta/pedidos";

export const metadata: Metadata = { title: "Pedido", robots: { index: false } };

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DetalhePedido id={id} />;
}

export default function Pedido({ params }: PageProps<"/conta/pedidos/[id]">) {
  return (
    <Suspense fallback={<p role="status">Carregando…</p>}>
      <Conteudo params={params} />
    </Suspense>
  );
}
