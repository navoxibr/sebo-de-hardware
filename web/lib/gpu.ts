import type { Produto } from "@/lib/types";

const normalizar = (valor: string) =>
  valor.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

export function extrairSerieGpu(modelo: string): string | undefined {
  const nvidia = modelo.match(/\b(RTX|GTX|GT)\s*(\d{3,4})\b/i);
  if (nvidia) return `${nvidia[1].toUpperCase()} ${nvidia[2].slice(0, 2)}`;

  const amd = modelo.match(/\bRX\s*(\d{3,4})\b/i);
  if (!amd) return undefined;
  const geracao = amd[1].length === 3 ? `${amd[1][0]}00` : `${amd[1][0]}000`;
  return `RX ${geracao}`;
}
export function extrairVramGpu(memoria: string): string | undefined {
  const quantidade = memoria.match(/\b(\d+(?:[.,]\d+)?)\s*GB\b/i)?.[1];
  return quantidade ? `${quantidade.replace(",", ".")}GB` : undefined;
}

export function valorFaceta(produto: Produto, chave: string): string {
  if (produto.categoria !== "placas-de-video") return produto.especificacoes[chave] ?? "";
  if (chave === "Modelo") return produto.modelo;
  if (chave === "Série") return extrairSerieGpu(produto.modelo) ?? "";
  if (chave === "Memória") {
    return extrairVramGpu(produto.especificacoes.Memória ?? "") ?? produto.especificacoes.Memória ?? "";
  }
  return produto.especificacoes[chave] ?? "";
}

/** Aceita os valores antigos de `spec_Memória` junto ao novo filtro por capacidade. */
export function correspondeFaceta(produto: Produto, chave: string, valores: string[]): boolean {
  if (!valores.length) return true;
  const atual = normalizar(valorFaceta(produto, chave));
  const valorAntigo = normalizar(produto.especificacoes[chave] ?? "");
  return valores.some((valor) => {
    const recebido = normalizar(valor);
    return recebido === atual || (chave === "Memória" && recebido === valorAntigo);
  });
}

export function facetaEstaAtiva(chave: string, valoresAtivos: string[], valor: string): boolean {
  if (chave !== "Memória") return valoresAtivos.includes(valor);
  const capacidade = normalizar(extrairVramGpu(valor) ?? valor);
  return valoresAtivos.some((atual) => normalizar(extrairVramGpu(atual) ?? atual) === capacidade);
}

export function alternarFaceta(chave: string, valoresAtivos: string[], valor: string): string[] {
  if (facetaEstaAtiva(chave, valoresAtivos, valor)) {
    return valoresAtivos.filter((atual) => !facetaEstaAtiva(chave, [atual], valor));
  }
  return [...valoresAtivos, valor];
}

export function rotuloPosicaoReferencia(
  preco: number,
  faixa?: { minimo: number; maximo: number },
): string | undefined {
  if (!faixa || !Number.isFinite(faixa.minimo) || !Number.isFinite(faixa.maximo) || faixa.minimo > faixa.maximo) {
    return undefined;
  }
  if (preco < faixa.minimo) return "Abaixo da referência";
  if (preco > faixa.maximo) return "Acima da referência";
  return "Dentro da faixa de referência";
}
