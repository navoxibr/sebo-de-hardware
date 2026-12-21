import { NextResponse } from "next/server";
import { connection } from "next/server";
import { modoApiHttp, publicacaoDeAnunciosAtiva } from "@/lib/anuncios/config";
import { api } from "@/lib/api";

export async function GET() {
  await connection();
  let regrasAnuncio = null;
  let descontoPix: number | null = null;
  let parcelas: { quantidade: number; taxaJuros: number }[] | null = null;
  try {
    const regras = await api.regras();
    regrasAnuncio = regras.anuncios ?? null;
    descontoPix = regras.descontoPix;
    parcelas = regras.parcelas;
  } catch {
    // Em HTTP, ausência de regras não vira um valor de demonstração.
  }
  return NextResponse.json({
    publicacaoAtiva: publicacaoDeAnunciosAtiva(),
    modoDemonstracao: !modoApiHttp(),
    regrasDisponiveis: descontoPix !== null,
    fotosApiDisponiveis: !modoApiHttp(),
    descontoPix,
    parcelas,
    anuncios: regrasAnuncio,
  }, { headers: { "Cache-Control": "no-store" } });
}
