import type { Metadata } from "next";
import { ListaPedidos } from "@/components/conta/pedidos";

export const metadata: Metadata = { title: "Meus pedidos", robots: { index: false } };

export default function Pedidos() {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-h2">Pedidos</h2>
      <ListaPedidos />
    </div>
  );
}
