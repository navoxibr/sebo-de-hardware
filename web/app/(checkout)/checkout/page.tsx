import type { Metadata } from "next";
import { Formulario } from "@/components/checkout/formulario";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };

export default function Checkout() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-h1">Finalizar compra</h1>
      <Formulario />
    </div>
  );
}
