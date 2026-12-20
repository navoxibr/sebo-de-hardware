import { api } from "@/lib/api";
import { respostaErroApi } from "@/lib/api/erro-response";

export async function GET(req: Request) {
  try {
    const q = new URL(req.url).searchParams.get("q")?.slice(0, 60) ?? "";
    const sugestoes = q.trim().length >= 2 ? await api.sugestoesBusca(q, 6) : [];
    return Response.json({ sugestoes });
  } catch (error) {
    return respostaErroApi(error);
  }
}
