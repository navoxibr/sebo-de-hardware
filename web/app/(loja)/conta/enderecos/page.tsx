import type { Metadata } from "next";
import { ListaEnderecos } from "@/components/conta/enderecos";

export const metadata: Metadata = { title: "Endereços", robots: { index: false } };

export default function Pagina() {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-h2">Endereços</h2>
      <ListaEnderecos />
    </div>
  );
}
