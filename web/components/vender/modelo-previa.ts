import type { RegrasAnuncio } from "@/lib/api/regras";
import type { RascunhoAnuncio } from "@/lib/anuncios/contrato";
import { CATEGORIAS } from "@/lib/config";
import type { Produto } from "@/lib/types";

export function produtoDaPrevia(
  rascunho: RascunhoAnuncio,
  opcoes: { descontoPix: number | null; parcelas: { quantidade: number; taxaJuros: number }[] | null },
): Produto {
  const categoria = CATEGORIAS.find((item) => item.slug === rascunho.categoria) ?? CATEGORIAS[0];
  const etiquetas = rascunho.etiqueta?.length === 3
    ? rascunho.etiqueta
    : categoria.etiquetaChaves.map((rotulo) => ({ rotulo, valor: "A informar" })) as [ { rotulo: string; valor: string }, { rotulo: string; valor: string }, { rotulo: string; valor: string } ];
  const preco = Math.max(0, Math.round((rascunho.preco ?? 0) * 100));
  const precoNovo = Math.max(0, Math.round((rascunho.precoNovo ?? 0) * 100));
  const precoPix = Math.max(0, Math.round(preco * (1 - (opcoes.descontoPix ?? 0))));
  const parcelas = (opcoes.parcelas ?? []).map((parcela) => {
    const total = Math.round(preco * (1 + parcela.taxaJuros));
    return { quantidade: parcela.quantidade, valor: Math.round(total / parcela.quantidade), taxaJuros: parcela.taxaJuros };
  });
  const economiaPercentual = precoNovo > 0 && precoPix < precoNovo ? Math.round((1 - precoPix / precoNovo) * 100) : 0;
  const testes = (rascunho.testes ?? []).filter((teste) => teste.nome.trim() && teste.resultado).map((teste) => ({
    nome: teste.nome,
    resultado: teste.resultado as "aprovado" | "atencao",
    detalhe: teste.detalhe || "Resultado informado pelo vendedor.",
  }));

  return {
    id: "previa-anuncio",
    slug: "previa-do-seu-anuncio",
    categoria: categoria.slug,
    marca: rascunho.marca ?? "",
    modelo: rascunho.modelo ?? "",
    condicao: rascunho.condicao ?? "bom",
    status: "disponivel",
    vendedor: { id: "seu-perfil", nome: "Seu perfil" },
    preco,
    precoPix,
    economiaPercentual,
    parcelas,
    precoNovo,
    etiqueta: etiquetas as Produto["etiqueta"],
    codigo: "RASCUNHO",
    especificacoes: Object.fromEntries(etiquetas.map((item) => [item.rotulo, item.valor])),
    testes,
    detalhesAnuncio: {
      defeitos: rascunho.defeitos ? [rascunho.defeitos] : [],
      reparos: rascunho.reparos ? [rascunho.reparos] : [],
      usadaEmMineracao: rascunho.usadaEmMineracao,
      temNotaFiscal: rascunho.temNotaFiscal,
      temCaixa: rascunho.temCaixa,
      acessorios: rascunho.acessorios,
      ...(typeof rascunho.temNotaFiscal === "boolean" ? { notaFiscal: rascunho.temNotaFiscal ? "sim" as const : "nao" as const } : {}),
    },
    ficha: {
      lote: "RASCUNHO",
      origem: "A informar",
      usoEstimado: "A informar",
      recebidoEm: new Date().toISOString(),
    },
    imagens: [],
    imagensAlt: [],
    fotosIlustrativas: true,
    criadoEm: new Date().toISOString(),
  };
}

export type OpcoesPrevia = {
  descontoPix: number | null;
  parcelas: { quantidade: number; taxaJuros: number }[] | null;
  anuncios?: RegrasAnuncio | null;
};
