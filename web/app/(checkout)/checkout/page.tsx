import type { Metadata } from "next";
import { Formulario } from "@/components/checkout/formulario";
import { api } from "@/lib/api";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };

export default async function Checkout() {
  const regras = await api.regras();
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-h1">Finalizar compra</h1>
      <Formulario regras={regras} />
    </div>
  );
}
