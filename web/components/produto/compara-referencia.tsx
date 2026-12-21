import { formatarPreco } from "@/lib/format";
import type { Produto, ReferenciaModelo } from "@/lib/types";

export function ComparaReferencia({
  produto,
  referencia,
}: {
  produto: Produto;
  referencia?: ReferenciaModelo | null;
}) {
  const amostra = referencia?.condicoes.find((item) => item.condicao === produto.condicao);
  const faixaDoModelo = amostra && amostra.amostras >= (referencia?.minimoAmostras ?? Number.POSITIVE_INFINITY)
    && amostra.minimo !== null && amostra.maximo !== null
    ? { minimo: amostra.minimo, maximo: amostra.maximo }
    : null;
  const faixa = faixaDoModelo ?? produto.faixaReferencia;

  if (!faixa) {
    return (
      <p className="text-sm text-tinta-suave" data-testid="faixa-referencia-indisponivel">
        Faixa de referência ainda indisponível para esta condição.
      </p>
    );
  }

  const comparacao = produto.precoPix < faixa.minimo
    ? "Abaixo da faixa informada"
    : produto.precoPix > faixa.maximo
      ? "Acima da faixa informada"
      : "Dentro da faixa informada";
  const demonstracao = faixaDoModelo && referencia?.origem === "demonstracao";

  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm" data-testid="comparacao-referencia">
      <span className="font-medium tabular-nums">Faixa de referência: {formatarPreco(faixa.minimo)} a {formatarPreco(faixa.maximo)}</span>
      <span className="text-tinta-suave">{comparacao}</span>
      {demonstracao ? <span className="text-xs font-medium text-cobre-texto">Demonstração</span> : null}
      {!faixaDoModelo ? <span className="text-xs text-tinta-suave">Informada no anúncio</span> : null}
    </div>
  );
}
