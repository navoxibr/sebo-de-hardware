import type { LancamentoCarteira } from "./contrato";

function neutralizarCelula(valor: string | number | null): string {
  let texto = valor === null ? "" : String(valor);
  if (/^\s*[=+\-@]/u.test(texto)) texto = `'${texto}`;
  return `"${texto.replaceAll('"', '""')}"`;
}

export function gerarCsvCarteira(lancamentos: LancamentoCarteira[]): string {
  const cabecalho = ["Movimentação", "Data", "Estado", "Preço", "Comissão", "Taxa Pix", "Líquido", "Valor"];
  const linhas = lancamentos.map((item) => [
    item.descricao,
    item.data,
    item.status,
    item.composicao?.preco ?? null,
    item.composicao?.comissao ?? null,
    item.composicao?.taxaPix ?? null,
    item.composicao?.liquido ?? null,
    item.valor,
  ]);
  return `\uFEFF${[cabecalho, ...linhas].map((linha) => linha.map(neutralizarCelula).join(";")).join("\r\n")}`;
}
