import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { modoApiHttp } from "@/lib/anuncios/config";
import { validarOrigem } from "@/lib/api/conta/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

const schema = z.object({ categoria: z.string().min(1).max(80), marca: z.string().trim().min(1).max(80), modelo: z.string().trim().min(1).max(140) }).strict();

export async function POST(request: NextRequest) {
  const origem = validarOrigem(request);
  if (origem) return origem;
  try { await tokenSessaoObrigatorio(); } catch { return NextResponse.json({ erro: "Entre para pedir a inclusão do modelo." }, { status: 401 }); }
  let entrada: unknown;
  try { entrada = await request.json(); } catch { return NextResponse.json({ erro: "Revise o modelo informado." }, { status: 400 }); }
  const validado = schema.safeParse(entrada);
  if (!validado.success) return NextResponse.json({ erro: "Informe categoria, marca e modelo." }, { status: 400 });
  if (modoApiHttp()) return NextResponse.json({ erro: "A solicitação de inclusão aguarda o contrato do Back #3." }, { status: 503 });
  return NextResponse.json({ status: "recebido", mensagem: "Pedido de inclusão anotado no mock. A equipe ainda não recebeu esta solicitação." }, { status: 202, headers: { "Cache-Control": "no-store" } });
}
