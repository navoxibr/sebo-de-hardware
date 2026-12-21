import type { Metadata } from "next";
import { CarteiraVendedor } from "@/components/conta/carteira";

export const metadata: Metadata = { title: "Carteira do vendedor", robots: { index: false } };

export default function PaginaCarteiraVendedor() {
  return <CarteiraVendedor />;
}
