import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CONDICOES } from "@/lib/config";
import { formatarPreco } from "@/lib/format";
import type { ModeloHardware, ReferenciaModelo } from "@/lib/types";

const MESES = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];

function nomeMes(valor: string) {
  const [ano, mes] = valor.split("-");
  const numeroMes = Number(mes);
  return `${MESES[numeroMes - 1] ?? mes} ${ano}`;
}

function periodo(inicio: string, fim: string) {
  const primeiro = nomeMes(inicio);
  const ultimo = nomeMes(fim);
  return `${primeiro} a ${ultimo}`;
}

function ConteudoReferencia({ referencia }: { referencia: ReferenciaModelo }) {
  return (
    <>
      {referencia.origem === "demonstracao" ? (
        <p className="border-b border-border pb-4 text-sm text-tinta-suave">Dados e anúncios de demonstração. Os valores não representam preços reais do mercado.</p>
      ) : null}

      <p className="text-xs text-tinta-suave sm:hidden">Deslize a tabela para conferir todas as colunas.</p>
      <Table scrollRegionLabel="Tabela de faixas de preço por condição">
          <TableCaption className="sr-only">Faixa de preço por condição, quantidade de amostras e período observado.</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Condição</TableHead>
              <TableHead scope="col">Faixa no Pix</TableHead>
              <TableHead scope="col">Amostras</TableHead>
              <TableHead scope="col">Período</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {referencia.condicoes.map((linha) => {
              const suficiente = linha.amostras >= referencia.minimoAmostras && linha.minimo !== null && linha.maximo !== null;
              return (
                <TableRow key={linha.condicao}>
                  <TableHead scope="row" className="font-medium text-foreground">{CONDICOES[linha.condicao].nome}</TableHead>
                  <TableCell className="tabular-nums">
                    {suficiente ? `${formatarPreco(linha.minimo!)} a ${formatarPreco(linha.maximo!)}` : "Amostras insuficientes"}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {linha.amostras} {linha.amostras === 1 ? "amostra" : "amostras"}
                    {!suficiente ? <span className="sr-only">; não há dados suficientes para calcular a faixa</span> : null}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{periodo(linha.inicio, linha.fim)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
      </Table>
      <p className="text-sm text-tinta-suave">
        Uma faixa só aparece quando há pelo menos {referencia.minimoAmostras} amostras daquela condição no período.
      </p>
    </>
  );
}

export function PrecosReferencia({ modelo }: { modelo: ModeloHardware }) {
  return (
    <section aria-labelledby="preco-referencia" className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 id="preco-referencia" className="text-h2">Preço de referência</h2>
        <p className="mt-1 max-w-[65ch] text-sm text-tinta-suave">Faixas observadas em anúncios do mesmo modelo, agrupadas pela condição da peça.</p>
      </div>
      {modelo.referencia ? (
        <ConteudoReferencia referencia={modelo.referencia} />
      ) : (
        <p className="max-w-[65ch] border-y border-border py-5 text-sm text-tinta-suave">
          Ainda não há histórico suficiente para calcular uma referência de preço para este modelo. Compare os anúncios ativos por condição e preço.
        </p>
      )}
    </section>
  );
}
