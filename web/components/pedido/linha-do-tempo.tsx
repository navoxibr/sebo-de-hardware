import type { Pedido } from "@/lib/api/checkout/contrato";
import { eventosDoPedido, estadoPedidoRotulo, type EventoPedido } from "@/lib/pedido";
import { formatarData } from "@/lib/format";

export function LinhaDoTempoPedido({ pedido }: { pedido: Pedido }) {
  return <LinhaDoTempoEventos eventos={eventosDoPedido(pedido)} />;
}

export function LinhaDoTempoEventos({ eventos, titulo = "Acompanhamento", id = "acompanhamento-pedido" }: { eventos: EventoPedido[]; titulo?: string; id?: string }) {
  return (
    <section aria-labelledby={id} className="max-w-xl">
      <h3 id={id} className="text-lg font-semibold">{titulo}</h3>
      <ol className="mt-4 flex flex-col" aria-label={titulo}>
        {eventos.map((evento, indice) => {
          const atual = indice === eventos.length - 1;
          return (
            <li key={`${evento.estado}-${evento.ocorridoEm}-${indice}`} className="flex gap-3">
              <span className="flex w-4 shrink-0 flex-col items-center" aria-hidden="true">
                <span className={`mt-1 size-3 rounded-full border ${atual ? "border-petroleo bg-petroleo" : "border-sucesso bg-sucesso-fundo"}`} />
                {!atual ? <span className="my-1 min-h-7 w-px flex-1 bg-border" /> : null}
              </span>
              <div className={`min-w-0 flex-1 pb-5 ${atual ? "" : "text-tinta-suave"}`}>
                <p className={`font-semibold ${atual ? "text-foreground" : ""}`}>{estadoPedidoRotulo(evento.estado)}</p>
                <time dateTime={evento.ocorridoEm} className="text-sm text-tinta-suave">{formatarData(evento.ocorridoEm)}</time>
                {evento.motivo ? <p className="mt-1 text-sm text-tinta-suave">{evento.motivo}</p> : null}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
