import { NextRequest, NextResponse } from "next/server";
import { atualizarConfiguracoesNegocioSchema } from "@/lib/api/equipe/contrato";
import { atualizarConfiguracoesNegocioEquipe, obterConfiguracaoEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { lerJsonEquipe, respostaErroEquipe, validarOrigemEquipe } from "@/lib/api/equipe/rotas";

export async function GET() {
  try {
    await exigirPermissaoEquipe("configuracoes:ler");
    return NextResponse.json(obterConfiguracaoEquipe(), { headers: { "cache-control": "no-store" } });
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}

export async function PATCH(request: NextRequest) {
  const origemInvalida = validarOrigemEquipe(request);
  if (origemInvalida) return origemInvalida;
  try {
    const equipe = await exigirPermissaoEquipe("configuracoes:editar");
    const entrada = atualizarConfiguracoesNegocioSchema.parse(await lerJsonEquipe(request));
    return NextResponse.json(atualizarConfiguracoesNegocioEquipe(entrada, equipe), { headers: { "cache-control": "no-store" } });
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
