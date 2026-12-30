import { z } from "zod";
import { modoApiHttp } from "@/lib/anuncios/config";
import { denunciarAnuncioSebo } from "@/lib/api/conta/denuncia";
import { respostaErroConta } from "@/lib/api/conta/rotas";
import { lerTokenSessao } from "@/lib/api/conta/servidor";

const denunciaSchema = z.object({
  anuncioId: z.string().trim().min(1).max(160),
  motivo: z.enum(["informacao-incorreta", "anuncio-duplicado", "item-indisponivel", "outro"]),
  descricao: z.string().trim().max(1000).optional().default(""),
}).strict();

export async function POST(request: Request) {
  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch {
    return Response.json({ erro: "Revise os dados da denúncia e tente novamente." }, { status: 400 });
  }

  const validacao = denunciaSchema.safeParse(corpo);
  if (!validacao.success) {
    return Response.json({ erro: "Revise os dados da denúncia e tente novamente." }, { status: 400 });
  }

  if (!modoApiHttp()) {
    return Response.json({ estado: "demonstracao", persistida: false }, { status: 202 });
  }

  try {
    const token = await lerTokenSessao();
    if (!token) {
      return Response.json({ erro: "Entre na sua conta para denunciar um anúncio.", codigo: "nao-autenticado" }, { status: 401 });
    }
    await denunciarAnuncioSebo(token, validacao.data);
    return Response.json({ estado: "recebida", persistida: true }, { status: 201 });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
