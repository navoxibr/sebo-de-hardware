import { z } from "zod";
import { obterCarteiraConta } from "@/lib/carteira/servidor";
import { respostaErroCarteira } from "@/lib/carteira/rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

const paginaSchema = z.coerce.number().int().min(1).max(10_000);

export async function GET(request: Request) {
  try {
    const token = await tokenSessaoObrigatorio();
    const url = new URL(request.url);
    const pagina = paginaSchema.parse(url.searchParams.get("page") ?? "1");
    return Response.json(await obterCarteiraConta(token, pagina), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroCarteira(erro);
  }
}
