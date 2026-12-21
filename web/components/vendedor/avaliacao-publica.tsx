import { NotaEstrelas } from "@/components/vendedor/nota-estrelas";
import type { AvaliacaoPublica } from "@/lib/api/vendedor-publico";

function dataAvaliacao(valor: string) {
  const data = new Date(valor);
  if (!Number.isFinite(data.getTime()) || data.getTime() === 0) return "Data não informada";
  return new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric", timeZone: "UTC" }).format(data);
}

export function AvaliacaoPublicaItem({ avaliacao }: { avaliacao: AvaliacaoPublica }) {
  return (
    <article className="border-b border-border py-5 last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <NotaEstrelas nota={avaliacao.nota} mostrarTexto={false} />
        <span className="text-sm text-tinta-suave">{avaliacao.autor}</span>
        <time className="text-sm text-tinta-suave" dateTime={avaliacao.criadaEm || undefined}>
          {dataAvaliacao(avaliacao.criadaEm)}
        </time>
      </div>
      <p className="mt-2 break-words text-sm leading-relaxed text-tinta">{avaliacao.comentario}</p>
      {avaliacao.resposta ? (
        <div className="mt-3 border-s border-border ps-3">
          <p className="text-sm font-medium">Resposta do vendedor</p>
          <p className="mt-1 break-words text-sm leading-relaxed text-tinta-suave">{avaliacao.resposta}</p>
        </div>
      ) : null}
    </article>
  );
}
