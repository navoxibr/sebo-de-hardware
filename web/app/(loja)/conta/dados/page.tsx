import type { Metadata } from "next";
import { DadosConta } from "@/components/conta/dados-privacidade";

export const metadata: Metadata = { title: "Dados e login", robots: { index: false } };

export default function Pagina() {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-h2">Dados e login</h2>
      <DadosConta />
    </div>
  );
}
