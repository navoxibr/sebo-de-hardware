import type { Metadata } from "next";
import { DestaquesEquipePainel } from "@/components/equipe/destaques";
import { obterDestaquesEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";

export const metadata: Metadata = { title: "Destaques e espaços" };

export default async function DestaquesEquipePage() {
  await exigirPermissaoEquipePagina("destaques:ler");
  return <DestaquesEquipePainel dados={obterDestaquesEquipe()} />;
}
