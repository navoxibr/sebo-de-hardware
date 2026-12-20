import type { Metadata } from "next";
import { AnunciosConta } from "@/components/conta/anuncios";

export const metadata: Metadata = { title: "Meus anúncios" };

export default function PaginaAnunciosConta() {
  return <AnunciosConta />;
}
