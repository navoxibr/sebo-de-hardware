"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type EnderecoCep = {
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
};

type EstadoCep = "parado" | "buscando" | "erro";

/** Busca dados públicos do CEP e cancela consultas antigas para evitar respostas fora de ordem. */
export function useCep() {
  const [estado, setEstado] = useState<EstadoCep>("parado");
  const [mensagem, setMensagem] = useState<string>();
  const requisicaoAtual = useRef<AbortController | null>(null);

  useEffect(() => () => requisicaoAtual.current?.abort(), []);

  const consultar = useCallback(async (valor: string): Promise<EnderecoCep | null> => {
    const cep = valor.replace(/\D/g, "");
    requisicaoAtual.current?.abort();
    requisicaoAtual.current = null;

    if (cep.length !== 8) {
      setEstado("parado");
      setMensagem(undefined);
      return null;
    }

    const controller = new AbortController();
    requisicaoAtual.current = controller;
    setEstado("buscando");
    setMensagem(undefined);

    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: controller.signal });
      if (!resposta.ok) throw new Error("Falha na consulta do CEP.");
      const dados = (await resposta.json()) as {
        erro?: boolean;
        logradouro?: string;
        bairro?: string;
        localidade?: string;
        uf?: string;
      };
      if (controller.signal.aborted || requisicaoAtual.current !== controller) return null;
      if (dados.erro) {
        setEstado("erro");
        setMensagem("Não achamos esse CEP. Confira os números ou preencha o endereço à mão.");
        return null;
      }

      setEstado("parado");
      setMensagem(undefined);
      return {
        logradouro: dados.logradouro ?? "",
        bairro: dados.bairro ?? "",
        cidade: dados.localidade ?? "",
        uf: dados.uf ?? "",
      };
    } catch {
      if (controller.signal.aborted || requisicaoAtual.current !== controller) return null;
      setEstado("erro");
      setMensagem("Não deu para consultar o CEP agora. Preencha o endereço à mão.");
      return null;
    }
  }, []);

  return { consultar, estado, mensagem };
}
