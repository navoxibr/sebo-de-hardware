"use client";

export interface CampoCartaoProps {
  gatewayDisponivel: boolean;
  tokenPagamento: string | null;
  aoReceberToken: (token: string | null) => void;
}

/** Ponto de montagem do elemento hospedado do gateway. A loja não coleta PAN nem CVV. */
export function CampoCartao({ gatewayDisponivel, tokenPagamento, aoReceberToken }: CampoCartaoProps) {
  void tokenPagamento;
  void aoReceberToken;
  if (!gatewayDisponivel) {
    return (
      <p role="status" className="rounded-xl border border-border bg-creme-escuro p-4 text-sm">
        Cartão temporariamente indisponível. O gateway ainda não foi configurado; nenhum dado de cartão será pedido ou enviado pela loja.
      </p>
    );
  }
  return (
    <div data-payment-element="gateway" aria-label="Campos seguros do provedor de pagamento" className="rounded-xl border border-border bg-papel p-4 text-sm">
      O campo seguro do provedor de pagamento será carregado aqui.
    </div>
  );
}
