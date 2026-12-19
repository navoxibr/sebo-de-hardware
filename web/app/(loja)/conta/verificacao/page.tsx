import type { Metadata } from "next";
import { VerificacaoConta } from "@/components/conta/verificacao";

export const metadata: Metadata = { title: "Verificação de identidade", robots: { index: false } };

export default function Pagina() {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-h2">Verificação de identidade</h2>
      <VerificacaoConta />
    </div>
  );
}
