import type { Metadata } from "next";
import { EditarAnuncioConta } from "@/components/conta/editar-anuncio";

export const metadata: Metadata = { title: "Editar anúncio", robots: { index: false } };

export default async function PaginaEditarAnuncio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditarAnuncioConta id={id} />;
}
