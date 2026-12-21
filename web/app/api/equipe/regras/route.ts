import { NextRequest, NextResponse } from "next/server";
import { atualizarConfiguracaoSchema } from "@/lib/api/equipe/contrato";
import { atualizarConfiguracaoEquipe, obterConfiguracaoEquipe } from "@/lib/api/equipe/mock";
import { exigirPermissaoEquipe } from "@/lib/api/equipe/servidor";
import { lerJsonEquipe, respostaErroEquipe, validarOrigemEquipe } from "@/lib/api/equipe/rotas";

export async function GET() {
  try {
    await exigirPermissaoEquipe("regras:ler");
    return NextResponse.json(obterConfiguracaoEquipe());
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}

export async function PATCH(request: NextRequest) {
  const origemInvalida = validarOrigemEquipe(request);
  if (origemInvalida) return origemInvalida;
  try {
    const equipe = await exigirPermissaoEquipe("regras:editar");
    const entrada = atualizarConfiguracaoSchema.parse(await lerJsonEquipe(request));
    return NextResponse.json(atualizarConfiguracaoEquipe(entrada, equipe));
  } catch (erro) {
    return respostaErroEquipe(erro);
  }
}
