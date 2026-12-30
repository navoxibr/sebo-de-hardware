import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { apagarCookieCadastro, concluirCadastroConta, gravarCookieSessao } from "@/lib/api/conta/servidor";
import { lerJson, respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

const entradaSchema = z.object({ cadastro: z.unknown(), dadosLegados: z.unknown().optional() }).strict();

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const entrada = entradaSchema.parse(await lerJson(request));
    const resultado = await concluirCadastroConta(entrada.cadastro, entrada.dadosLegados);
    await gravarCookieSessao(resultado.token);
    await apagarCookieCadastro();
    return NextResponse.json({ usuario: resultado.usuario, conta: resultado.conta });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
