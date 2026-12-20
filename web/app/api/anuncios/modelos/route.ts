import { NextResponse } from "next/server";
import { connection } from "next/server";
import { api } from "@/lib/api";

export async function GET(request: Request) {
  await connection();
  const termo = new URL(request.url).searchParams.get("q")?.slice(0, 100) ?? "";
  if (termo.trim().length < 2) return NextResponse.json({ modelos: [] }, { headers: { "Cache-Control": "no-store" } });
  try {
    const modelos = await api.buscarModelos(termo);
    return NextResponse.json({ modelos: modelos.map(({ id, slug, categoria, marca, modelo, especificacoes, origem, referencia }) => ({ id, slug, categoria, marca, modelo, especificacoes, origem, referencia })) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ erro: "O catálogo está temporariamente indisponível." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
