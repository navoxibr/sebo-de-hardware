"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatarCep, formatarPreco } from "@/lib/format";

type Resultado =
  | { tipo: "ok"; local: string; opcoes: { nome: string; prazo: string; valor: number }[] }
  | { tipo: "erro"; mensagem: string };

/** Frete por CEP. Cidade vem do ViaCEP; valores e prazos são mock até haver transportadora. */
export function Frete() {
  const [cep, setCep] = useState("");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [pendente, iniciar] = useTransition();

  function calcular(e: React.FormEvent) {
    e.preventDefault();
    const digitos = cep.replace(/\D/g, "");
    if (digitos.length !== 8) {
      setResultado({ tipo: "erro", mensagem: "Digite os 8 números do CEP." });
      return;
    }
    iniciar(async () => {
      try {
        const r = await fetch(`https://viacep.com.br/ws/${digitos}/json/`);
        const d = (await r.json()) as { erro?: boolean; localidade?: string; uf?: string };
        if (d.erro) {
          setResultado({ tipo: "erro", mensagem: "Não achamos esse CEP. Confira os números." });
          return;
        }
        setResultado({
          tipo: "ok",
          local: `${d.localidade}, ${d.uf}`,
          opcoes: [
            { nome: "PAC", prazo: "7 a 10 dias úteis", valor: 2890 },
            { nome: "SEDEX", prazo: "2 a 4 dias úteis", valor: 4590 },
          ],
        });
      } catch {
        setResultado({ tipo: "erro", mensagem: "Não deu para consultar o CEP agora. Tente de novo." });
      }
    });
  }

  return (
    <form onSubmit={calcular} className="flex flex-col gap-2 rounded-xl border border-border bg-papel p-4">
      <label htmlFor="cep-pdp" className="text-sm font-semibold">
        Calcule o frete
      </label>
      <div className="flex gap-2">
        <Input
          id="cep-pdp"
          name="cep"
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          value={cep}
          onChange={(e) => setCep(formatarCep(e.target.value))}
          aria-invalid={resultado?.tipo === "erro"}
          aria-describedby="frete-resultado"
          className="h-10 flex-1 rounded-md px-4"
        />
        <Button type="submit" variant="outline" disabled={pendente}>
          {pendente ? "Calculando…" : "Calcular"}
        </Button>
      </div>
      <div id="frete-resultado" aria-live="polite">
        {resultado?.tipo === "erro" ? <p className="text-sm text-destructive">{resultado.mensagem}</p> : null}
        {resultado?.tipo === "ok" ? (
          <div className="flex flex-col gap-1 pt-1 text-sm">
            <p className="text-tinta-suave">Entrega para {resultado.local}</p>
            <ul>
              {resultado.opcoes.map((o) => (
                <li key={o.nome} className="flex justify-between gap-4 py-0.5">
                  <span>
                    <span className="font-semibold">{o.nome}</span> · {o.prazo}
                  </span>
                  <span className="font-semibold tabular-nums">{formatarPreco(o.valor)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </form>
  );
}
