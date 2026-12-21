"use client";

import { useId, useState } from "react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatarPreco } from "@/lib/format";
import type { PontoHistoricoReferencia } from "@/lib/types";

const WIDTH = 760;
const HEIGHT = 340;
const PLOT = { left: 72, right: 744, top: 20, bottom: 280 };

function rotuloMes(valor: string) {
  const [ano, mes] = valor.split("-").map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, 1));
  return new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" }).format(data).replace(".", "") + `/${ano}`;
}

export function HistoricoModelo({ pontos }: { pontos: PontoHistoricoReferencia[] }) {
  const [pontoAtivo, setPontoAtivo] = useState<number | null>(null);
  const idGrafico = useId();
  if (pontos.length < 6) {
    return (
      <section aria-labelledby="historico-modelo" className="flex min-w-0 flex-col gap-3">
        <h2 id="historico-modelo" className="text-h2">Histórico de preço</h2>
        <p className="max-w-[65ch] border-y border-border py-5 text-sm text-tinta-suave">
          Ainda não há seis meses de amostras para mostrar a evolução do preço deste modelo.
        </p>
      </section>
    );
  }

  const valores = pontos.map((ponto) => ponto.valorMedio);
  const menor = Math.floor(Math.min(...valores) / 10_000) * 10_000 - 5_000;
  const maior = Math.ceil(Math.max(...valores) / 10_000) * 10_000 + 5_000;
  const escalaY = (valor: number) => PLOT.top + ((maior - valor) / (maior - menor)) * (PLOT.bottom - PLOT.top);
  const escalaX = (indice: number) => PLOT.left + (indice / (pontos.length - 1)) * (PLOT.right - PLOT.left);
  const coordenadas = pontos.map((ponto, indice) => ({ x: escalaX(indice), y: escalaY(ponto.valorMedio) }));
  const caminho = coordenadas.map(({ x, y }) => `${x},${y}`).join(" ");

  return (
    <section aria-labelledby="historico-modelo" className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 id="historico-modelo" className="text-h2">Histórico de seis meses</h2>
        <p className="mt-1 max-w-[65ch] text-sm text-tinta-suave">Preço médio no Pix dos anúncios registrados, de {rotuloMes(pontos[0].mes)} a {rotuloMes(pontos[pontos.length - 1].mes)}.</p>
      </div>

      <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,0.8fr)]">
        <div className="relative aspect-[2/1] min-h-52 w-full min-w-0">
          <svg
            aria-labelledby="titulo-grafico-modelo descricao-grafico-modelo"
            className="size-full overflow-visible text-tinta-suave"
            role="img"
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          >
            <title id="titulo-grafico-modelo">Histórico de seis meses do preço médio no Pix</title>
            <desc id="descricao-grafico-modelo">Uma linha mostra o preço médio em cada mês. Os mesmos valores aparecem na tabela ao lado ou abaixo do gráfico.</desc>
            {[0, 1, 2, 3, 4].map((indice) => {
              const valor = menor + ((maior - menor) * indice) / 4;
              const y = escalaY(valor);
              return (
                <g key={indice}>
                  <line x1={PLOT.left} x2={PLOT.right} y1={y} y2={y} className="stroke-border" strokeWidth="1" />
                  <text x={PLOT.left - 10} y={y + 4} textAnchor="end" className="hidden fill-current text-[12px] sm:inline">{formatarPreco(Math.round(valor))}</text>
                </g>
              );
            })}
            <polyline points={caminho} fill="none" stroke="var(--chart-1)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {coordenadas.map(({ x, y }, indice) => (
              <circle key={pontos[indice].mes} cx={x} cy={y} r="5" fill="var(--chart-1)" stroke="var(--papel)" strokeWidth="2" />
            ))}
            {pontos.map((ponto, indice) => (
              <text key={ponto.mes} x={escalaX(indice)} y={HEIGHT - 18} textAnchor="middle" className="hidden fill-current text-[12px] sm:inline">
                {rotuloMes(ponto.mes)}
              </text>
            ))}
          </svg>

          {pontos.map((ponto, indice) => {
            const x = (escalaX(indice) / WIDTH) * 100;
            const y = (escalaY(ponto.valorMedio) / HEIGHT) * 100;
            const mes = rotuloMes(ponto.mes);
            const preco = formatarPreco(ponto.valorMedio);
            const idDica = `${idGrafico}-ponto-${indice}`;
            const ativo = pontoAtivo === indice;
            const transformacao = indice === 0
              ? "translateY(calc(-100% - 10px))"
              : indice === pontos.length - 1
                ? "translate(-100%, calc(-100% - 10px))"
                : "translate(-50%, calc(-100% - 10px))";
            return (
              <div key={ponto.mes}>
                <button
                  type="button"
                  aria-label={`${mes}: preço médio no Pix ${preco}, ${ponto.amostras} ${ponto.amostras === 1 ? "amostra" : "amostras"}`}
                  aria-describedby={ativo ? idDica : undefined}
                  className="group absolute size-10 -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo"
                  style={{ left: `${x}%`, top: `${y}%` }}
                  onFocus={() => setPontoAtivo(indice)}
                  onBlur={() => setPontoAtivo(null)}
                  onPointerEnter={() => setPontoAtivo(indice)}
                  onPointerLeave={(evento) => {
                    if (evento.currentTarget !== document.activeElement) setPontoAtivo(null);
                  }}
                >
                  <span aria-hidden className="mx-auto block size-3 rounded-full border-2 border-papel bg-chart-1 outline outline-1 outline-chart-1 transition-transform duration-(--dur-curta) group-hover:scale-125 group-focus-visible:scale-125" />
                </button>
                {ativo ? (
                  <span
                    id={idDica}
                    role="tooltip"
                    className="pointer-events-none absolute z-20 flex -translate-y-1/2 flex-col gap-0.5 whitespace-nowrap rounded-md bg-foreground px-3 py-2 text-xs text-background"
                    style={{ left: `${x}%`, top: `${y}%`, transform: transformacao }}
                  >
                    <span className="font-semibold">{mes}</span>
                    <span>{preco} no Pix</span>
                    <span>{ponto.amostras} {ponto.amostras === 1 ? "amostra" : "amostras"}</span>
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>

        <Table scrollRegionLabel="Tabela de valores mensais do histórico">
            <TableCaption className="sr-only">Valores mensais que correspondem aos pontos do gráfico de preço.</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Mês</TableHead>
                <TableHead scope="col">Preço médio no Pix</TableHead>
                <TableHead scope="col">Amostras</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pontos.map((ponto) => (
                <TableRow key={ponto.mes}>
                  <TableHead scope="row" className="font-medium text-foreground">{rotuloMes(ponto.mes)}</TableHead>
                  <TableCell className="whitespace-nowrap tabular-nums">{formatarPreco(ponto.valorMedio)}</TableCell>
                  <TableCell className="tabular-nums">{ponto.amostras}</TableCell>
                </TableRow>
              ))}
            </TableBody>
        </Table>
      </div>
    </section>
  );
}
