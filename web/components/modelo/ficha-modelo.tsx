import Image from "next/image";
import { ICONE_CATEGORIA } from "@/components/produto/card-produto";
import type { ModeloHardware } from "@/lib/types";

export function FichaModelo({ modelo }: { modelo: ModeloHardware }) {
  const Icone = ICONE_CATEGORIA[modelo.categoria];
  const especificacoes = Object.entries(modelo.especificacoes);

  return (
    <section aria-labelledby="ficha-modelo" className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-10">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[10px] bg-papel">
        {modelo.imagens[0] ? (
          <Image
            src={modelo.imagens[0]}
            alt=""
            fill
            sizes="(min-width: 1024px) 48vw, 100vw"
            className="object-cover"
            priority
          />
        ) : (
          <Icone aria-hidden strokeWidth={1.25} className="absolute inset-0 m-auto size-20 text-petroleo/70" />
        )}
        <span className="absolute bottom-3 left-3 rounded-md bg-papel/95 px-2 py-1 text-xs text-tinta">
          Imagem ilustrativa
        </span>
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <p className="text-sm text-tinta-suave">{modelo.marca}</p>
          <h1 className="text-h2 text-pretty">{modelo.modelo}</h1>
        </div>
        <div>
          <h2 id="ficha-modelo" className="text-lg font-semibold">Ficha técnica</h2>
          {especificacoes.length ? (
            <dl className="mt-2 grid gap-x-8 sm:grid-cols-2">
              {especificacoes.map(([nome, valor]) => (
                <div key={nome} className="border-b border-border py-3">
                  <dt className="text-sm text-tinta-suave">{nome}</dt>
                  <dd className="font-medium tabular-nums">{valor}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 text-sm text-tinta-suave">Ainda não há especificações cadastradas para este modelo.</p>
          )}
        </div>
      </div>
    </section>
  );
}
