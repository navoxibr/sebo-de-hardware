import type { Metadata } from "next";
import { ConfiguracaoEquipeForm } from "@/components/equipe/configuracao";
import { obterConfiguracaoEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";

export const metadata: Metadata = { title: "Regras e cupons" };

export default async function RegrasEquipePage(props: PageProps<"/admin/regras">) {
  await exigirPermissaoEquipePagina("regras:ler");
  const params = await props.searchParams;
  const aba = params.aba === "cupons" ? "cupons" : "regras";
  return <ConfiguracaoEquipeForm configuracao={obterConfiguracaoEquipe()} abaInicial={aba} />;
}
