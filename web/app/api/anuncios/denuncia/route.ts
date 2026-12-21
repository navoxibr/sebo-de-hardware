import { z } from "zod";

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

  const modo = process.env.SEBO_API_MODO?.trim().toLowerCase() || "mock";
  if (modo !== "mock") {
    return Response.json({ erro: "O envio de denúncias ainda não está disponível." }, { status: 503 });
  }

  return Response.json({ estado: "demonstracao", persistida: false }, { status: 202 });
}
