import type { NextRequest } from "next/server";
import { z } from "zod";
import { abrirDisputaPedido, obterPedidoConta } from "@/lib/api/checkout/servidor";
import { respostaErroCheckout, lerJsonCheckout } from "@/lib/api/checkout/rotas";
import { respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { LIMITES_DISPUTA, podeAbrirDisputa, validarEvidenciasPorMotivo } from "@/lib/pedido";

const entradaDisputa = z.object({
  motivo: z.enum(["item_diferente", "defeito_nao_declarado", "item_faltando", "avaria_no_transporte", "nao_recebido"]),
  descricao: z.string().trim().min(10).max(LIMITES_DISPUTA.maxDescricao),
  anexos: z.array(z.object({ id: z.string().min(1), tipo: z.string().min(1) }).strict()).max(LIMITES_DISPUTA.maxArquivos),
  avisosConfirmados: z.literal(true),
}).strict();

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const { id } = await params;
    const dados = entradaDisputa.parse(await lerJsonCheckout(request));
    const erroEvidencias = validarEvidenciasPorMotivo(dados.motivo, dados.anexos);
    if (erroEvidencias) return Response.json({ erro: erroEvidencias, codigo: "evidencia-incompleta" }, { status: 400 });
    const token = await tokenSessaoObrigatorio();
    const pedido = await obterPedidoConta(id, token);
    if (!podeAbrirDisputa(pedido)) {
      return Response.json({ erro: "A disputa só pode ser aberta para um pedido entregue e dentro do prazo de contestação.", codigo: "disputa-indisponivel" }, { status: 409 });
    }
    const atualizado = await abrirDisputaPedido(id, token, dados);
    return Response.json({ pedido: atualizado }, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    const respostaConta = respostaErroConta(erro);
    return respostaConta.status === 500 ? respostaErroCheckout(erro) : respostaConta;
  }
}
