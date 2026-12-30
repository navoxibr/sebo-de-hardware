import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { codigoContaSchema, emailContaSchema } from "@/lib/api/conta/contrato";
import { gravarCookieCadastro, gravarCookieSessao, verificarCodigoConta } from "@/lib/api/conta/servidor";
import { lerJson, respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

const entradaSchema = z.object({
  email: emailContaSchema,
  challengeId: z.string().min(1),
  codigo: codigoContaSchema,
  dadosLegados: z.unknown().optional(),
}).strict();

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const entrada = entradaSchema.parse(await lerJson(request));
    const resultado = await verificarCodigoConta(entrada.email, entrada.challengeId, entrada.codigo, entrada.dadosLegados);
    if ("tokenCadastro" in resultado) {
      await gravarCookieCadastro(resultado.tokenCadastro);
      return NextResponse.json({ cadastroPendente: true });
    }
    await gravarCookieSessao(resultado.token);
    return NextResponse.json({ usuario: resultado.usuario, conta: resultado.conta });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
