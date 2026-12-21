import { gerarCsvCarteira } from "@/lib/carteira/csv";
import { tokenSessaoObrigatorio } from "@/lib/api/conta/servidor";
import { exportarCarteiraConta } from "@/lib/carteira/servidor";
import { respostaErroCarteira } from "@/lib/carteira/rotas";

export async function GET() {
  try {
    const token = await tokenSessaoObrigatorio();
    const csv = gerarCsvCarteira(await exportarCarteiraConta(token));
    return new Response(csv, {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": 'attachment; filename="extrato-carteira.csv"',
        "Content-Type": "text/csv; charset=utf-8",
      },
    });
  } catch (erro) {
    return respostaErroCarteira(erro);
  }
}
