import type { NextRequest } from "next/server";
import { respostaErroVendas } from "@/lib/api/vendas/rotas";
import { adicionarFotosVendaConta } from "@/lib/api/vendas/servidor";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { validarOrigem } from "@/lib/api/conta/rotas";

type ContextoVenda = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: ContextoVenda) {
  const origem = validarOrigem(request);
  if (origem) return origem;
  try {
    const token = await tokenSessaoObrigatorio();
    const { id } = await params;
    const formulario = await request.formData();
    const arquivos = formulario.getAll("fotos").filter((valor): valor is File => valor instanceof File);
    const venda = await adicionarFotosVendaConta(token, id, arquivos);
    return Response.json(venda, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroVendas(erro);
  }
}
