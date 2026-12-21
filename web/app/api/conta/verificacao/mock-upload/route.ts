import { NextResponse, type NextRequest } from "next/server";
import { concluirUploadVerificacaoMockSeguro, obterCodigoModoMock, tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { respostaErroConta, validarOrigem } from "@/lib/api/conta/rotas";

const TAMANHO_MAXIMO = 10 * 1024 * 1024;

function erroUpload(mensagem: string, codigo: string, status: number): Error & { codigo: string; status: number } {
  return Object.assign(new Error(mensagem), { codigo, status });
}

async function lerCorpoLimitado(request: Request): Promise<Uint8Array> {
  const tamanhoCabecalho = Number(request.headers.get("content-length"));
  if (Number.isFinite(tamanhoCabecalho) && tamanhoCabecalho > TAMANHO_MAXIMO) {
    throw erroUpload("O arquivo ultrapassa o limite de 10 MB.", "arquivo-grande-demais", 413);
  }
  if (!request.body) throw erroUpload("O arquivo não chegou. Tente enviar novamente.", "arquivo-vazio", 400);

  const reader = request.body.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > TAMANHO_MAXIMO) {
        await reader.cancel();
        throw erroUpload("O arquivo ultrapassa o limite de 10 MB.", "arquivo-grande-demais", 413);
      }
      partes.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const parte of partes) {
    bytes.set(parte, offset);
    offset += parte.byteLength;
    parte.fill(0);
  }
  partes.length = 0;
  return bytes;
}

export async function PUT(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  try {
    if (!obterCodigoModoMock()) return NextResponse.json({ erro: "Rota de demonstração indisponível.", codigo: "rota-mock-desativada" }, { status: 404 });
    const token = await tokenSessaoObrigatorio();
    const arquivoId = new URL(request.url).searchParams.get("id");
    const contentType = request.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
    if (!arquivoId || arquivoId.length > 160) throw erroUpload("Escolha o arquivo novamente.", "arquivo-nao-encontrado", 400);
    const bytes = await lerCorpoLimitado(request);
    try {
      concluirUploadVerificacaoMockSeguro(token, arquivoId, contentType, bytes);
    } finally {
      bytes.fill(0);
    }
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroConta(erro);
  }
}
