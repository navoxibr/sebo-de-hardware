import { pdfBoleto } from "@/lib/api/checkout/servidor";
import { respostaErroCheckout } from "@/lib/api/checkout/rotas";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const pdf = await pdfBoleto(id);
    const corpo = new ArrayBuffer(pdf.byteLength);
    new Uint8Array(corpo).set(pdf);
    return new Response(corpo, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="boleto-${id}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (erro) {
    return respostaErroCheckout(erro);
  }
}
