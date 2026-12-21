import type { Metadata } from "next";
import { ConfiguracaoNegocioForm } from "@/components/equipe/configuracao-negocio";
import { obterConfiguracaoEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipePagina } from "@/lib/api/equipe/pagina";

export const metadata: Metadata = { title: "Configurações de negócio" };

export default async function ConfiguracoesNegocioPage() {
  await exigirPermissaoEquipePagina("configuracoes:ler");
  return <ConfiguracaoNegocioForm configuracao={obterConfiguracaoEquipe()} />;
}
