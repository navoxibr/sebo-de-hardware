export interface ParcelaRegra {
  quantidade: number;
  taxaJuros: number;
}

export interface RegrasAnuncio {
  /** Fração da venda retida pela plataforma, quando definida pela equipe. */
  comissaoPercentual?: number;
  prazoRevisaoDias?: number;
  prazoEnvioDias?: number;
  prazoRepasseDias?: number;
  pisoPropostasMinimoPercentual?: number;
  pisoPropostasMaximoPercentual?: number;
  pisoPropostasPadraoPercentual?: number;
}

export interface Regras {
  descontoPix: number;
  parcelas: ParcelaRegra[];
  prazoContestacaoDias: number;
  meiosPagamento: ("pix" | "cartao" | "boleto")[];
  expiracaoPixHoras: number;
  vencimentoBoletoDiasUteis: number;
  anuncios?: RegrasAnuncio;
}

/** Valores de demonstração conforme as decisões padrão do plano. */
export const REGRAS_MOCK: Regras = {
  descontoPix: 0.1,
  parcelas: Array.from({ length: 12 }, (_, indice) => ({ quantidade: indice + 1, taxaJuros: 0 })),
  prazoContestacaoDias: 7,
  meiosPagamento: ["pix", "cartao", "boleto"],
  expiracaoPixHoras: 2,
  vencimentoBoletoDiasUteis: 3,
  anuncios: { pisoPropostasMinimoPercentual: 50, pisoPropostasMaximoPercentual: 95, pisoPropostasPadraoPercentual: 70 },
};
