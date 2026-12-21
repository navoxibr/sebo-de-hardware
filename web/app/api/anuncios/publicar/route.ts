import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { publicacaoDeAnunciosAtiva, modoApiHttp } from "@/lib/anuncios/config";
import { esquemaPublicacaoAnuncio } from "@/lib/validacao";
import { obterVerificacaoConta, tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const token = await tokenSessaoObrigatorio();
    const verificacao = await obterVerificacaoConta(token);
    if (!verificacao.cpfVerificado || verificacao.status !== "aprovado") {
      return NextResponse.json({ erro: "Aprove sua identidade antes de publicar um anúncio.", codigo: "identidade-nao-aprovada" }, { status: 403 });
    }
  } catch (erro) {
    return respostaErroConta(erro);
  }
  if (!publicacaoDeAnunciosAtiva()) {
    return NextResponse.json({ erro: "A publicação de anúncios está desativada enquanto as regras de venda são confirmadas.", codigo: "publicacao-desativada" }, { status: 503 });
  }
  if (modoApiHttp()) {
    return NextResponse.json({ erro: "Sua conta de vendedor e as regras de criação ainda não estão ligadas ao Back.", codigo: "contrato-vendedor-pendente" }, { status: 503 });
  }
  let entrada: unknown;
  try {
    entrada = await request.json();
  } catch {
    return NextResponse.json({ erro: "Revise os dados do anúncio e tente novamente.", codigo: "entrada-invalida" }, { status: 400 });
  }
  const privateSchema = esquemaPublicacaoAnuncio.extend({
    serialPrivado: z.string().max(120).optional(),
    pisoPropostasPercentual: z.number().min(50).max(95).optional(),
  }).strict();
  const resultado = privateSchema.safeParse(entrada);
  if (!resultado.success) {
    return NextResponse.json({ erro: "Há dados faltando ou inválidos no anúncio. Volte à etapa indicada e revise os campos.", codigo: "validacao-anuncio" }, { status: 400 });
  }
  return NextResponse.json({
    id: `anuncio-mock-${Date.now()}`,
    status: "em_revisao",
    mensagem: "O rascunho foi encaminhado à revisão simulada. A revisão não foi persistida na API.",
  }, { status: 202, headers: { "Cache-Control": "no-store" } });
}
