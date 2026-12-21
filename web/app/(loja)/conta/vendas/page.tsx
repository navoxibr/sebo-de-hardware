import type { Metadata } from "next";
import { MinhasVendas } from "@/components/conta/vendas";

export const metadata: Metadata = { title: "Minhas vendas", robots: { index: false } };

export default function Vendas() {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-h2">Minhas vendas</h2>
      <MinhasVendas />
    </div>
  );
}
