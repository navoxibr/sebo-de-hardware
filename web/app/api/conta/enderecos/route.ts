import { NextResponse, type NextRequest } from "next/server";
import { editarEnderecoConta, obterResumoConta, salvarEnderecoConta, tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { lerJson, respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

export async function GET() {
  try {
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json({ enderecos: (await obterResumoConta(token)).enderecos });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const entrada = await lerJson(request);
    const token = await tokenSessaoObrigatorio();
    return NextResponse.json({ endereco: await salvarEnderecoConta(token, entrada) }, { status: 201 });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}

export async function PATCH(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    const entrada = await lerJson(request) as { id?: unknown };
    if (!entrada || typeof entrada.id !== "string" || !entrada.id) {
      return NextResponse.json({ erro: "Escolha o endereço que quer editar.", codigo: "dados-invalidos" }, { status: 400 });
    }
    const token = await tokenSessaoObrigatorio();
    const { id, ...dados } = entrada;
    return NextResponse.json({ endereco: await editarEnderecoConta(token, id, dados) });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
