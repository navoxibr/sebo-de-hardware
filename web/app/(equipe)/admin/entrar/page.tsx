import type { Metadata } from "next";
import { FormularioEntradaEquipe } from "@/components/equipe/formulario-entrada";

export const metadata: Metadata = { title: "Acesso da equipe" };

export default function EntradaEquipePage() {
  return <FormularioEntradaEquipe destino="/admin" />;
}
