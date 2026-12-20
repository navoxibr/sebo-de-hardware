import type { Metadata } from "next";
import { PaginaTexto } from "@/components/layout/pagina-texto";
import { api } from "@/lib/api";

export const metadata: Metadata = {
  title: "Compra protegida",
  description: "Entenda como o pagamento e a confirmação de recebimento funcionam.",
};

export default async function CompraProtegida() {
  const regras = await api.regras();
  return (
    <PaginaTexto titulo="Compra protegida">
      <p>Quando você compra, o pagamento fica retido até a confirmação do recebimento. Assim, há tempo para conferir se o pacote chegou e se corresponde ao anúncio.</p>
      <ol className="flex flex-col gap-3">
        <li className="rounded-xl bg-papel p-5"><h2 className="font-sans! text-lg font-semibold">1. Você faz o pedido</h2><p>O pagamento é processado e o valor fica protegido durante o envio.</p></li>
        <li className="rounded-xl bg-papel p-5"><h2 className="font-sans! text-lg font-semibold">2. Você recebe a peça</h2><p>Confira a unidade e as informações do anúncio.</p></li>
        <li className="rounded-xl bg-papel p-5"><h2 className="font-sans! text-lg font-semibold">3. Confirme ou conteste</h2><p>Confirme o recebimento ou abra uma contestação em até {regras.prazoContestacaoDias} dias do recebimento. O prazo é definido pelas regras da loja.</p></li>
      </ol>
      <p>Os testes de funcionamento que aparecem no anúncio são informados pelo vendedor.</p>
    </PaginaTexto>
  );
}
