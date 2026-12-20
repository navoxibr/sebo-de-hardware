import type { NextRequest } from "next/server";
import { z } from "zod";
import { lerJsonCheckout, respostaErroCheckout } from "@/lib/api/checkout/rotas";
import { enviarAnexoDisputaPedido, obterPedidoConta, removerAnexoDisputaPedido } from "@/lib/api/checkout/servidor";
import { respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { LIMITES_DISPUTA, podeAbrirDisputa, validarAnexoDisputa, validarConteudoAnexoDisputa } from "@/lib/pedido";

const entradaRemocao = z.object({ anexoId: z.string().min(1).max(160) }).strict();

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  const tamanho = Number(request.headers.get("content-length"));
  if (Number.isFinite(tamanho) && tamanho > LIMITES_DISPUTA.maxBytesPorArquivo + 1024 * 1024) {
    return Response.json({ erro: "Cada arquivo pode ter até 50 MB.", codigo: "anexo-grande" }, { status: 413 });
  }
  try {
    const { id } = await params;
    const token = await tokenSessaoObrigatorio();
    const pedido = await obterPedidoConta(id, token);
    if (!podeAbrirDisputa(pedido)) {
      return Response.json({ erro: "A disputa só pode ser aberta para um pedido entregue e dentro do prazo de contestação.", codigo: "disputa-indisponivel" }, { status: 409 });
    }
    let dados: FormData;
    try {
      dados = await request.formData();
    } catch {
      return Response.json({ erro: "Não foi possível ler o arquivo. Selecione e tente novamente.", codigo: "arquivo-invalido" }, { status: 400 });
    }
    const arquivo = dados.get("arquivo");
    if (!(arquivo instanceof File)) {
      return Response.json({ erro: "Escolha uma foto ou vídeo para enviar.", codigo: "arquivo-invalido" }, { status: 400 });
    }
    const erroArquivo = validarAnexoDisputa(arquivo);
    if (erroArquivo) return Response.json({ erro: erroArquivo, codigo: "anexo-invalido" }, { status: 400 });
    const erroConteudo = await validarConteudoAnexoDisputa(arquivo);
    if (erroConteudo) return Response.json({ erro: erroConteudo, codigo: "arquivo-invalido" }, { status: 400 });
    const anexo = await enviarAnexoDisputaPedido(id, token, arquivo);
    return Response.json({ anexo }, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    const respostaConta = respostaErroConta(erro);
    return respostaConta.status === 500 ? respostaErroCheckout(erro) : respostaConta;
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const { id } = await params;
    const dados = entradaRemocao.parse(await lerJsonCheckout(request));
    const token = await tokenSessaoObrigatorio();
    await obterPedidoConta(id, token);
    await removerAnexoDisputaPedido(id, token, dados.anexoId);
    return new Response(null, { status: 204 });
  } catch (erro) {
    const respostaConta = respostaErroConta(erro);
    return respostaConta.status === 500 ? respostaErroCheckout(erro) : respostaConta;
  }
}
