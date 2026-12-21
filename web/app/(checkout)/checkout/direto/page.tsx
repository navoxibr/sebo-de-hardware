import type { Metadata } from "next";
import { Formulario } from "@/components/checkout/formulario";
import { api } from "@/lib/api";

export const metadata: Metadata = { title: "Compra direta", robots: { index: false } };

export default async function CompraDireta() {
  const regras = await api.regras();
  const demonstracao = process.env.SEBO_API_MODO?.trim().toLowerCase() !== "http";
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-h1">Finalizar compra</h1>
      <p className="-mt-5 text-sm text-tinta-suave">Compra direta: só esta peça entra no pedido. Seu carrinho continua como está.</p>
      <Formulario regras={regras} modo="direto" demonstracao={demonstracao} />
    </div>
  );
}
