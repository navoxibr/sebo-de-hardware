"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { OpcaoFrete } from "@/lib/api/checkout/contrato";
import { formatarCep, formatarPreco } from "@/lib/format";

type Resultado =
  | { tipo: "ok"; local: string; opcoes: OpcaoFrete[] }
  | { tipo: "erro"; mensagem: string };

export function Frete({ slug }: { slug: string }) {
  const [cep, setCep] = useState("");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [pendente, setPendente] = useState(false);

  async function calcular(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const digitos = cep.replace(/\D/g, "");
    if (digitos.length !== 8) {
      setResultado({ tipo: "erro", mensagem: "Digite os 8 números do CEP." });
      return;
    }
    setPendente(true);
    try {
      const consultaCep = await fetch(`https://viacep.com.br/ws/${digitos}/json/`, { cache: "no-store" });
      const endereco = await consultaCep.json() as { erro?: boolean; localidade?: string; uf?: string };
      if (!consultaCep.ok || endereco.erro || !endereco.localidade || !endereco.uf) {
        setResultado({ tipo: "erro", mensagem: "Não achamos esse CEP. Confira os números." });
        return;
      }
      const resposta = await fetch("/api/frete", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ slug, cep: digitos, cidade: endereco.localidade, uf: endereco.uf }),
      });
      const dados = await resposta.json() as {
        grupos?: { opcoes: OpcaoFrete[] }[];
        erro?: string;
      };
      if (!resposta.ok) {
        setResultado({ tipo: "erro", mensagem: dados.erro ?? "Não foi possível cotar o frete agora." });
        return;
      }
      const opcoes = dados.grupos?.flatMap((grupo) => grupo.opcoes) ?? [];
      if (opcoes.length === 0) {
        setResultado({ tipo: "erro", mensagem: "Não há opções de entrega para esse CEP. Confira o endereço ou tente outro CEP." });
        return;
      }
      setResultado({ tipo: "ok", local: `${endereco.localidade}, ${endereco.uf}`, opcoes });
    } catch {
      setResultado({ tipo: "erro", mensagem: "Não deu para consultar o frete agora. Tente de novo." });
    } finally {
      setPendente(false);
    }
  }

  return (
    <form onSubmit={(evento) => void calcular(evento)} className="flex flex-col gap-2 rounded-xl border border-border bg-papel p-4">
      <label htmlFor="cep-pdp" className="text-sm font-semibold">Calcule o frete</label>
      <div className="flex gap-2">
        <Input
          id="cep-pdp"
          name="cep"
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          value={cep}
          onChange={(evento) => setCep(formatarCep(evento.target.value))}
          aria-invalid={resultado?.tipo === "erro"}
          aria-describedby="frete-resultado"
          className="h-10 flex-1 rounded-md px-4"
        />
        <Button type="submit" variant="outline" disabled={pendente}>
          {pendente ? "Consultando…" : "Calcular"}
        </Button>
      </div>
      <div id="frete-resultado" aria-live="polite">
        {resultado?.tipo === "erro" ? <p className="text-sm text-destructive">{resultado.mensagem}</p> : null}
        {resultado?.tipo === "ok" ? (
          <div className="flex flex-col gap-1 pt-1 text-sm">
            <p className="text-tinta-suave">Entrega para {resultado.local}</p>
            <ul>
              {resultado.opcoes.map((opcao) => (
                <li key={opcao.id} className="flex justify-between gap-4 py-0.5">
                  <span><span className="font-semibold">{opcao.nome}</span> · {opcao.prazo}</span>
                  <span className="font-semibold tabular-nums">{formatarPreco(opcao.valor)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </form>
  );
}
