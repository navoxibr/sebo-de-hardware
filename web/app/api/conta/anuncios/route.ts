import { NextResponse } from "next/server";
import { modoApiHttp } from "@/lib/anuncios/config";
import { respostaErroConta } from "@/lib/api/conta/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

export async function GET() {
  try { await tokenSessaoObrigatorio(); } catch (erro) { return respostaErroConta(erro); }
  if (modoApiHttp()) return NextResponse.json({ erro: "A lista de anúncios aguarda o contrato de vendedor do Back #4." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ dadosDemonstracao: true, anuncios: [
    { id: "demo-anuncio-revisao", modelo: "GeForce RTX 3060 12GB", condicao: "muito-bom", status: "em revisão", propostas: 2, atualizadoEm: "2026-12-18" },
    { id: "demo-anuncio-rascunho", modelo: "Radeon RX 6600 8GB", condicao: "bom", status: "rascunho", propostas: 0, atualizadoEm: "2026-12-16" },
  ] }, { headers: { "Cache-Control": "no-store" } });
}
