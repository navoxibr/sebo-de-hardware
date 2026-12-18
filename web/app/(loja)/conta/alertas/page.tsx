import type { Metadata } from "next";
import { ListaAlertas } from "@/components/conta/listas";

export const metadata: Metadata = { title: "Alertas de peça", robots: { index: false } };

export default function Pagina() {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-h2">Alertas de peça</h2>
      <ListaAlertas />
    </div>
  );
}
