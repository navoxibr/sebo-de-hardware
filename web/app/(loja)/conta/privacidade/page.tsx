import type { Metadata } from "next";
import { PrivacidadeConta } from "@/components/conta/dados-privacidade";

export const metadata: Metadata = { title: "Privacidade", robots: { index: false } };

export default function Pagina() {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-h2">Privacidade</h2>
      <PrivacidadeConta />
    </div>
  );
}
