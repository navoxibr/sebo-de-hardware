import type { Metadata } from "next";
import { ListaSalvos } from "@/components/conta/listas";

export const metadata: Metadata = { title: "Salvos", robots: { index: false } };

export default function Pagina() {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-h2">Salvos</h2>
      <ListaSalvos />
    </div>
  );
}
