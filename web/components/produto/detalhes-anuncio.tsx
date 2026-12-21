import type { DetalhesAnuncio } from "@/lib/types";

const GRUPOS = [
  ["Defeitos", "defeitos"],
  ["Reparos", "reparos"],
  ["Acessórios", "acessorios"],
] as const;

export function DetalhesAnuncio({
  detalhes,
  demonstracao = false,
}: {
  detalhes?: DetalhesAnuncio;
  demonstracao?: boolean;
}) {
  return (
    <section aria-labelledby="detalhes-anuncio-titulo" className="mt-8 max-w-3xl">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="detalhes-anuncio-titulo" className="text-base font-semibold">Detalhes informados no anúncio</h2>
        {demonstracao ? <span className="text-xs font-medium text-cobre-texto">Dados de demonstração</span> : null}
      </div>
      <dl className="mt-3 grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {GRUPOS.map(([rotulo, chave]) => {
          const valores = detalhes?.[chave];
          return (
            <div key={chave} className="border-b border-border pb-3">
              <dt className="text-sm text-tinta-suave">{rotulo}</dt>
              <dd className="mt-1 break-words font-medium">{Array.isArray(valores) ? (valores.length ? valores.join(", ") : "Não informado") : valores || "Não informado"}</dd>
            </div>
          );
        })}
        <div className="border-b border-border pb-3">
          <dt className="text-sm text-tinta-suave">Nota fiscal</dt>
          <dd className="mt-1 font-medium">
            {detalhes?.notaFiscal === "sim" ? "Sim" : detalhes?.notaFiscal === "nao" ? "Não" : "Não informado"}
          </dd>
        </div>
      </dl>
    </section>
  );
}
