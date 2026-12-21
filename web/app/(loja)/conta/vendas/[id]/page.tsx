import type { Metadata } from "next";
import { DetalheVenda } from "@/components/conta/vendas";

export const metadata: Metadata = { title: "Detalhe da venda", robots: { index: false } };

export default async function Venda({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DetalheVenda id={id} />;
}
