import { api } from "@/lib/api";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 60) ?? "";
  const sugestoes = q.trim().length >= 2 ? await api.sugestoesBusca(q, 6) : [];
  return Response.json({ sugestoes });
}
