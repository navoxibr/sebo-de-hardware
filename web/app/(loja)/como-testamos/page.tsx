import type { Metadata } from "next";
import { PaginaTexto } from "@/components/layout/pagina-texto";
import { CATEGORIAS } from "@/lib/config";
import { TESTES } from "@/lib/mocks/catalogo";

export const metadata: Metadata = {
  title: "Testes informados pelo vendedor",
  description: "Entenda como ler os testes informados pelo vendedor em cada anúncio.",
};

const ETAPAS = [
  ["Leia o anúncio", "A descrição, a condição e as especificações ajudam a entender a unidade anunciada."],
  ["Confira os testes", "Os resultados são informados pelo vendedor e aparecem na ficha quando disponíveis."],
  ["Tire dúvidas", "Use o canal de atendimento antes da compra se alguma informação estiver incompleta."],
];

export default function ComoTestamos() {
  return (
    <PaginaTexto titulo="Testes informados pelo vendedor">
      <p className="max-w-[60ch]">Os testes dos anúncios são informados pelo vendedor. O Sebo não executa nem valida os testes. Confira os resultados e a condição antes de comprar.</p>

      <ol className="flex flex-col gap-3">
        {ETAPAS.map(([t, d], i) => (
          <li key={t} className="flex gap-4 rounded-xl bg-papel p-5">
            <span className="font-display text-3xl font-extrabold text-cobre-texto tabular-nums">{i + 1}</span>
            <div>
              <h2 className="font-sans! text-lg font-semibold">{t}</h2>
              <p className="text-base">{d}</p>
            </div>
          </li>
        ))}
      </ol>

      <section aria-labelledby="checklist" className="flex flex-col gap-4">
        <h2 id="checklist" className="text-h2">Exemplos de testes que podem aparecer</h2>
        <p className="text-base text-tinta-suave">A lista varia por anúncio. Estes exemplos não significam que a loja tenha executado ou conferido os testes.</p>
        <div className="flex flex-col gap-3">
          {CATEGORIAS.map((c) => (
            <div key={c.slug} className="rounded-xl border border-border bg-papel p-5">
              <h3 className="text-lg font-semibold">{c.nome}</h3>
              <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-base">
                {TESTES[c.slug].map(([nome]) => (
                  <li key={nome}>{nome}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </PaginaTexto>
  );
}
