import { listarAnunciosConta } from "@/lib/anuncios/conta-servidor";
import { respostaErroAnuncioConta } from "@/lib/anuncios/conta-rotas";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";

export async function GET() {
  try {
    const token = await tokenSessaoObrigatorio();
    return Response.json(await listarAnunciosConta(token), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return respostaErroAnuncioConta(erro);
  }
}
