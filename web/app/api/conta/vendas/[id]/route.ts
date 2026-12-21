import type { NextRequest } from "next/server";
import { respostaErroVendas } from "@/lib/api/vendas/rotas";
import { marcarVendaPostadaConta, obterVendaConta } from "@/lib/api/vendas/servidor";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { validarOrigem } from "@/lib/api/conta/rotas";

type ContextoVenda = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: ContextoVenda) {
  try {
    const token = await tokenSessaoObrigatorio();
    const { id } = await params;
    const venda = await obterVendaConta(token, id);
    return Response.json(venda, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroVendas(erro);
  }
}

export async function POST(request: NextRequest, { params }: ContextoVenda) {
  const origem = validarOrigem(request);
  if (origem) return origem;
  try {
    const token = await tokenSessaoObrigatorio();
    const { id } = await params;
    const corpo = await request.json() as { acao?: unknown; rastreio?: unknown };
    if (corpo.acao !== "postar") return Response.json({ erro: "Ação inválida.", codigo: "acao-invalida" }, { status: 400 });
    if (corpo.rastreio !== undefined && (typeof corpo.rastreio !== "string" || corpo.rastreio.length > 80)) {
      return Response.json({ erro: "Confira o código de rastreio.", codigo: "rastreio-invalido" }, { status: 400 });
    }
    const venda = await marcarVendaPostadaConta(token, id, corpo.rastreio as string | undefined);
    return Response.json(venda, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroVendas(erro);
  }
}
