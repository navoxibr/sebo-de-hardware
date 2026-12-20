import type { Metadata } from "next";
import { Suspense } from "react";
import { AbrirDisputaForm } from "@/components/pedido/abrir-disputa";

export const metadata: Metadata = { title: "Abrir disputa", robots: { index: false } };

export default async function DisputaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<p role="status">Carregando pedido…</p>}>
      <AbrirDisputaForm id={id} />
    </Suspense>
  );
}
