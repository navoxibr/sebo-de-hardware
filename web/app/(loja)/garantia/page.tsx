import type { Metadata } from "next";
import Link from "next/link";
import { PaginaTexto } from "@/components/layout/pagina-texto";
import { REGRAS } from "@/lib/config";

export const metadata: Metadata = { title: "Garantia e devolução" };

export default function Garantia() {
  return (
    <PaginaTexto titulo={`Garantia de ${REGRAS.garantiaDias} dias em toda peça`}>
      <p>
        Toda peça sai testada e com {REGRAS.garantiaDias} dias de garantia a partir do recebimento. Se ela apresentar defeito de funcionamento nesse prazo, a gente resolve.
      </p>

      <section aria-labelledby="devolver" className="flex flex-col gap-2">
        <h2 id="devolver" className="text-h2">Devolução em {REGRAS.diasParaDevolver} dias</h2>
        <p>
          Comprou pela internet e não quis a peça? Você pode devolver em até {REGRAS.diasParaDevolver} dias corridos depois de receber, sem precisar explicar o motivo.
        </p>
      </section>

      <section aria-labelledby="cobre" className="flex flex-col gap-2">
        <h2 id="cobre" className="text-h2">O que a garantia cobre</h2>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>Peça que não liga ou falha no uso normal.</li>
          <li>Diferença entre o que a ficha da peça diz e o que chegou.</li>
        </ul>
        <p>Marcas de uso descritas na condição da peça (como arranhões em “Com marcas”) não são defeito.</p>
      </section>

      <p>
        Dúvidas? Veja as <Link href="/ajuda" className="font-semibold text-cobre-texto underline">perguntas frequentes</Link>.
      </p>
    </PaginaTexto>
  );
}
