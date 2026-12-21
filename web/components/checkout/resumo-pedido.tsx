import type { CotacaoCheckout } from "@/lib/api/checkout/contrato";
import { formatarPreco } from "@/lib/format";

export function ResumoPedido({ cotacao, cotando, atualizada = true }: { cotacao: CotacaoCheckout | null; cotando: boolean; atualizada?: boolean }) {
  if (!cotacao) {
    return <p role="status" className="text-sm text-tinta-suave">Informe o CEP para conferir frete e total calculados pela loja.</p>;
  }

  return (
    <div aria-live="polite" aria-busy={cotando || !atualizada} className="flex flex-col gap-4">
      {cotando || !atualizada ? <p className="text-sm text-tinta-suave">{cotando ? "Atualizando a cotação…" : "Esta cotação ficou desatualizada; confira os dados antes de continuar."}</p> : null}
      <ul className="flex flex-col gap-3">
        {cotacao.itens.map((produto) => (
          <li key={produto.slug} className="flex justify-between gap-3 text-sm">
            <span className="min-w-0">{produto.marca} {produto.modelo}</span>
            <span className="shrink-0 tabular-nums">{formatarPreco(cotacao.pagamento === "pix" ? produto.precoPix : produto.preco)}</span>
          </li>
        ))}
      </ul>
      {cotacao.indisponiveis.length ? (
        <p className="rounded-xl bg-creme-escuro p-3 text-sm">{cotacao.indisponiveis.length} peça(s) indisponível(is) saíram da cotação.</p>
      ) : null}
      <dl className="flex flex-col gap-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between"><dt>Peças</dt><dd className="tabular-nums">{formatarPreco(cotacao.totais.subtotal)}</dd></div>
          {cotacao.grupos.map((grupo) => {
            const selecionada = grupo.opcoes.find((opcao) => opcao.id === grupo.selecionada);
            const unicaOpcao = grupo.opcoes.length === 1 ? grupo.opcoes[0] : null;
            const valorFrete = unicaOpcao?.valor ?? selecionada?.valor;
            return (
              <div key={grupo.id} className="flex justify-between gap-3">
                <dt className="min-w-0">{unicaOpcao ? `Envio direto · ${grupo.vendedorNome}` : `Frete · ${grupo.vendedorNome}`}</dt>
                <dd className="shrink-0 tabular-nums">{valorFrete !== undefined ? formatarPreco(valorFrete) : "A escolher"}</dd>
              </div>
            );
          })}
        {cotacao.totais.desconto > 0 ? <div className="flex justify-between text-sucesso"><dt>Descontos</dt><dd className="tabular-nums">−{formatarPreco(cotacao.totais.desconto)}</dd></div> : null}
        <div className="flex items-baseline justify-between border-t border-border pt-3 text-base font-semibold">
          <dt>Total</dt>
          <dd className="font-display text-2xl font-extrabold tabular-nums">{cotacao.totais.total === null ? "Aguardando frete" : formatarPreco(cotacao.totais.total)}</dd>
        </div>
        {cotacao.grupos.length > 1 ? <p className="text-xs text-tinta-suave">A API reúne os pedidos dos vendedores em um grupo de compra.</p> : null}
      </dl>
    </div>
  );
}
