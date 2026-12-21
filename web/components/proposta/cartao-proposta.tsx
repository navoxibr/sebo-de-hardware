import Link from "next/link";
import { ArrowRight, Check, Clock3, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ContagemProposta } from "@/components/proposta/contagem-proposta";
import type { PapelMensagens, Proposta } from "@/lib/api/mensagens/contrato";
import { formatarPreco } from "@/lib/format";

type Acoes = {
  aceitar: (proposta: Proposta) => void;
  recusar: (proposta: Proposta) => void;
  contrapropor: (proposta: Proposta) => void;
  pendente: boolean;
};

export function CartaoProposta({ proposta, papel, acoes }: { proposta: Proposta; papel: PapelMensagens; acoes: Acoes }) {
  const recebeuComoVendedor = papel === "vendedor" && proposta.status === "pendente";
  const recebeuComoComprador = papel === "comprador" && proposta.status === "contraproposta";
  const podeResponder = recebeuComoVendedor || recebeuComoComprador;
  const ativa = proposta.status === "pendente" || proposta.status === "contraproposta";
  const aprovada = proposta.status === "aceita" || proposta.status === "comprada";
  const titulo = proposta.status === "contraproposta" ? "Contraproposta" : proposta.status === "aceita" ? "Proposta aceita" : proposta.status === "recusada" ? "Proposta recusada" : proposta.status === "expirada" ? "Proposta vencida" : proposta.status === "comprada" ? "Compra de demonstração" : "Proposta enviada";

  return (
    <article className="w-full max-w-md rounded-lg border border-border bg-papel p-4" aria-label={titulo}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">{titulo}</p>
          <p className="mt-1 font-display text-xl font-semibold tabular-nums">{formatarPreco(proposta.valorCentavos)}</p>
        </div>
        <span className="rounded-md border border-border px-2 py-1 text-xs">Rodada {proposta.rodada} de {proposta.maxRodadas}</span>
      </div>
      {ativa ? (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-tinta-suave"><Clock3 aria-hidden className="size-4" /><ContagemProposta prazo={proposta.expiraEm} rotulo="Válida por" /></p>
      ) : null}
      {aprovada && proposta.reservaExpiraEm ? (
        <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm font-medium text-sucesso"><Check aria-hidden className="size-4" /><ContagemProposta prazo={proposta.reservaExpiraEm} rotulo="Reserva" /></p>
      ) : null}
      {proposta.status === "expirada" ? <p className="mt-2 text-sm text-tinta-suave">O prazo terminou e a reserva não está mais disponível.</p> : null}
      {proposta.status === "aceita" && papel === "vendedor" ? <p className="mt-2 text-sm text-tinta-suave">A reserva está disponível para o comprador durante 2 horas.</p> : null}
      {proposta.status === "comprada" ? <p className="mt-2 text-sm text-tinta-suave">Nenhum pagamento real foi processado.</p> : null}

      {podeResponder ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" disabled={acoes.pendente} onClick={() => acoes.aceitar(proposta)}><Check aria-hidden /> Aceitar</Button>
          <Button size="sm" variant="outline" disabled={acoes.pendente} onClick={() => acoes.recusar(proposta)}><X aria-hidden /> Recusar</Button>
          {proposta.rodada < proposta.maxRodadas ? <Button size="sm" variant="outline" disabled={acoes.pendente} onClick={() => acoes.contrapropor(proposta)}>Contrapropor</Button> : null}
        </div>
      ) : null}
      {ativa && proposta.rodada >= proposta.maxRodadas ? <p className="mt-3 text-sm text-tinta-suave">Limite de rodadas atingido; ainda é possível aceitar ou recusar.</p> : null}
      {proposta.status === "aceita" && papel === "comprador" && proposta.reservaExpiraEm ? (
        <Link className={buttonVariants({ className: "mt-4 w-full sm:w-auto" })} href={`/checkout/proposta/${encodeURIComponent(proposta.id)}`}>
          Comprar por {formatarPreco(proposta.valorCentavos)} <ArrowRight aria-hidden />
        </Link>
      ) : null}
    </article>
  );
}
