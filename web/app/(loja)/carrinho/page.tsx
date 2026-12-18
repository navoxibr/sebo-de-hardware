import type { Metadata } from "next";
import { PaginaCarrinho } from "@/components/carrinho/pagina-carrinho";
import { api } from "@/lib/api";

export const metadata: Metadata = { title: "Carrinho", robots: { index: false } };

export default async function Carrinho() {
  const sugestoes = await api.recentes(4);
  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-8 px-4 py-8 md:px-6">
      <h1 className="text-h1">Carrinho</h1>
      <PaginaCarrinho sugestoes={sugestoes} />
    </div>
  );
}
