import { useId } from "react";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatarData, formatarPreco } from "@/lib/format";
import {
  ROTULOS_ESTADO_DISPUTA,
  ROTULOS_RESULTADO_DISPUTA,
  rotuloMotivoDisputa,
  type DisputaPedido,
  type RepasseDisputa,
} from "@/lib/pedido";

const ETAPAS: { valor: string; rotulo: string }[] = [
  { valor: "aberta", rotulo: "Aberta" },
  { valor: "em_analise", rotulo: "Em análise" },
  { valor: "aguardando_resposta", rotulo: "Aguardando resposta" },
  { valor: "decidida", rotulo: "Decidida" },
];

interface StatusDisputaProps {
  disputa: DisputaPedido;
  repasse?: RepasseDisputa;
  vendedor?: boolean;
  demonstracao?: boolean;
}

export function StatusDisputa({ disputa, repasse, vendedor = false, demonstracao = false }: StatusDisputaProps) {
  const tituloId = `status-disputa-${useId().replaceAll(":", "")}`;
  const etapaAtual = ETAPAS.findIndex((etapa) => etapa.valor === disputa.estado);
  const progresso = etapaAtual > 0 ? `${(etapaAtual / (ETAPAS.length - 1)) * 75}%` : "0%";
  const estadoRotulo = ROTULOS_ESTADO_DISPUTA[disputa.estado] ?? "Atualização da disputa";
  const titulo = vendedor
    ? repasse?.estado === "liberado"
      ? "Repasse liberado"
      : repasse?.estado === "reembolsado"
        ? "Repasse reembolsado"
        : disputa.estado === "decidida" && !repasse
          ? "Repasse atualizado"
          : "Repasse bloqueado"
    : repasse
      ? repasse.estado === "bloqueado"
      ? "Repasse bloqueado"
      : repasse.estado === "liberado"
        ? "Repasse liberado"
        : "Repasse reembolsado"
      : "Status da disputa";

  return (
    <section aria-labelledby={tituloId} className="max-w-2xl rounded-bloco border border-border bg-papel p-4 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h3 id={tituloId} className="text-lg font-semibold">{titulo}</h3>
        <Badge variant="outline">{estadoRotulo}</Badge>
      </header>

      <p className="mt-2 max-w-prose text-sm text-tinta-suave">
        {vendedor && (!repasse || repasse.estado === "bloqueado")
          ? "O repasse fica bloqueado enquanto a disputa é analisada."
          : repasse?.estado === "bloqueado"
          ? "O valor fica retido enquanto a disputa é analisada."
          : repasse?.estado === "liberado"
            ? "A decisão liberou o repasse conforme os valores informados pela API."
            : repasse?.estado === "reembolsado"
              ? "A decisão reembolsou o valor conforme os valores informados pela API."
              : disputa.estado === "decidida"
                ? "A análise foi concluída. Veja abaixo o resultado informado pela API."
                : disputa.estado === "aguardando_resposta"
                  ? "A equipe aguarda uma resposta para continuar a análise."
                  : disputa.estado === "em_analise"
                    ? "A equipe está analisando as evidências."
                    : "A disputa foi recebida pela equipe."}
      </p>

      <div className="relative mt-5">
        <span aria-hidden className="absolute inset-x-[12.5%] top-3 hidden h-px bg-border lg:block" />
        <span aria-hidden className="absolute left-[12.5%] top-3 hidden h-px bg-petroleo lg:block" style={{ width: progresso }} />
        <ol aria-label="Etapas da disputa" className="relative grid grid-cols-2 gap-x-4 gap-y-3 lg:grid-cols-4">
          {ETAPAS.map((etapa, indice) => {
            const concluida = etapaAtual >= 0 && indice < etapaAtual;
            const atual = indice === etapaAtual;
            return (
              <li key={etapa.valor} aria-current={atual ? "step" : undefined} className="flex min-w-0 items-center gap-2 text-sm lg:flex-col lg:items-start">
                <span
                  aria-hidden
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full border ${concluida || atual ? "border-petroleo bg-petroleo text-papel" : "border-border bg-papel text-tinta-suave"}`}
                >
                  {concluida ? <Check className="size-3.5" /> : null}
                </span>
                <span className={atual ? "font-semibold text-foreground" : "text-tinta-suave"}>{etapa.rotulo}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <dl className="mt-5 grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-tinta-suave">Motivo</dt>
          <dd className="mt-1 font-semibold">{rotuloMotivoDisputa(disputa.motivo)}</dd>
        </div>
        {vendedor ? (
          <div>
            <dt className="text-sm text-tinta-suave">Motivo do bloqueio</dt>
            <dd className="mt-1 font-semibold">{repasse?.motivo ?? "Disputa em andamento"}</dd>
          </div>
        ) : null}
        {repasse ? (
          <div>
            <dt className="text-sm text-tinta-suave">Valor retido</dt>
            <dd className="mt-1 font-semibold tabular-nums">{formatarPreco(repasse.valorRetido)}</dd>
          </div>
        ) : null}
        {!repasse && disputa.descricao ? (
          <div className="sm:col-span-2">
            <dt className="text-sm text-tinta-suave">Descrição enviada</dt>
            <dd className="mt-1 whitespace-pre-wrap text-sm">{disputa.descricao}</dd>
          </div>
        ) : null}
      </dl>

      <p className="mt-4 border-t border-border pt-4 text-sm text-tinta-suave">
        {repasse?.proximoPasso || disputa.proximoPasso || "Acompanhe as atualizações pelo e-mail do ticket de suporte."}
      </p>

      {disputa.estado === "decidida" ? (
        <section aria-label="Resultado da disputa" className="mt-4 border-t border-border pt-4">
          <h4 className="font-semibold">Resultado da disputa</h4>
          {disputa.resultado ? (
            <>
              <p className="mt-2">{ROTULOS_RESULTADO_DISPUTA[disputa.resultado.decisao]}</p>
              <p className="mt-1 text-sm text-tinta-suave">{disputa.resultado.resumo}</p>
              <time dateTime={disputa.resultado.decididaEm} className="mt-1 block text-sm text-tinta-suave">
                Decidida em {formatarData(disputa.resultado.decididaEm)}.
              </time>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div className="flex justify-between gap-3"><dt className="text-tinta-suave">Reembolso ao comprador</dt><dd className="font-semibold tabular-nums">{formatarPreco(disputa.resultado.valores.reembolsoComprador)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-tinta-suave">Frete de volta</dt><dd className="font-semibold tabular-nums">{formatarPreco(disputa.resultado.valores.freteRetorno)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-tinta-suave">Custo de análise</dt><dd className="font-semibold tabular-nums">{formatarPreco(disputa.resultado.valores.custoAnalise)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-tinta-suave">Repasse ao vendedor</dt><dd className="font-semibold tabular-nums">{formatarPreco(disputa.resultado.valores.repasseVendedor)}</dd></div>
              </dl>
            </>
          ) : (
            <p className="mt-2 text-sm text-tinta-suave">O resultado e os valores ainda não foram enviados pela API.</p>
          )}
        </section>
      ) : null}

      {demonstracao ? <p className="mt-4 text-xs text-tinta-suave">Este registro é uma demonstração.</p> : null}
    </section>
  );
}
