import type { Metadata } from "next";
import { PaginaTexto } from "@/components/layout/pagina-texto";
import { CATEGORIAS, REGRAS } from "@/lib/config";
import { TESTES } from "@/lib/mocks/catalogo";

export const metadata: Metadata = {
  title: "Como testamos",
  description: "Como cada peça usada é recebida, limpa, testada e etiquetada antes de ir para a loja.",
};

const ETAPAS = [
  ["Recebemos", "Cada peça chega de um dono real. Anotamos de onde veio e quando chegou."],
  ["Limpamos", "Limpeza completa. Quando precisa, trocamos a pasta térmica."],
  ["Testamos", "Rodamos os testes da categoria e registramos o resultado de cada um."],
  ["Etiquetamos", `A peça ganha a etiqueta, a ficha da peça e ${REGRAS.garantiaDias} dias de garantia.`],
];

export default function ComoTestamos() {
  return (
    <PaginaTexto titulo="Como testamos cada peça">
      <p>
        Comprar usado dá medo: será que funciona? Por isso nenhuma peça vai para a loja sem passar por quatro etapas e sem ficha. O que testamos aparece na aba Testes de cada peça.
      </p>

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
        <h2 id="checklist" className="text-h2">O que testamos em cada categoria</h2>
        <p className="text-base text-tinta-suave">Checklist atual. Pode ganhar novos testes com o tempo.</p>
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
