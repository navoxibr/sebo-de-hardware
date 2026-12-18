import { api } from "@/lib/api";

/** Dados atuais das peças do carrinho (preço e se ainda estão disponíveis). */
export async function GET(req: Request) {
  const slugs = (new URL(req.url).searchParams.get("slugs") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 30);
  const produtos = (await Promise.all(slugs.map((s) => api.buscarPorSlug(s)))).filter((p) => p !== null);
  return Response.json({ produtos });
}
