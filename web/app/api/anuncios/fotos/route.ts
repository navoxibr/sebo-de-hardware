import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { modoApiHttp } from "@/lib/anuncios/config";
import { validarOrigem } from "@/lib/api/conta/rotas";

const TAMANHO_MAXIMO = 12 * 1024 * 1024;

function tipoReal(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return "image/png";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export async function POST(request: NextRequest) {
  const origemInvalida = validarOrigem(request);
  if (origemInvalida) return origemInvalida;
  if (modoApiHttp()) {
    return NextResponse.json({ erro: "O serviço de fotos de anúncios ainda não está disponível.", codigo: "upload-indisponivel" }, { status: 503 });
  }
  let dados: FormData;
  try {
    dados = await request.formData();
  } catch {
    return NextResponse.json({ erro: "Escolha uma imagem JPG, PNG ou WebP.", codigo: "arquivo-invalido" }, { status: 400 });
  }
  const arquivo = dados.get("foto");
  if (!(arquivo instanceof File)) return NextResponse.json({ erro: "Escolha uma foto da peça.", codigo: "arquivo-obrigatorio" }, { status: 400 });
  if (arquivo.size < 1 || arquivo.size > TAMANHO_MAXIMO) {
    return NextResponse.json({ erro: "Cada foto precisa ter até 12 MB.", codigo: "tamanho-invalido" }, { status: 413 });
  }
  const buffer = new Uint8Array(await arquivo.arrayBuffer());
  const tipo = tipoReal(buffer);
  if (!tipo || tipo !== arquivo.type) {
    return NextResponse.json({ erro: "O conteúdo da foto não corresponde a um JPG, PNG ou WebP válido.", codigo: "tipo-invalido" }, { status: 415 });
  }
  return NextResponse.json({ fotoId: randomUUID(), tipo, armazenada: false }, { headers: { "Cache-Control": "no-store" } });
}
