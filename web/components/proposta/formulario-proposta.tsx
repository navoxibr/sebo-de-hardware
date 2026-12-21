"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import type { ValidadePropostaHoras } from "@/lib/api/mensagens/contrato";

export type ResultadoFormularioProposta = { ok: true } | { ok: false; mensagem: string };

export function FormularioProposta({
  aberto,
  aoMudar,
  titulo,
  descricao,
  enviar,
  valorInicialCentavos,
}: {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
  titulo: string;
  descricao: string;
  enviar: (entrada: { valorCentavos: number; validadeHoras: ValidadePropostaHoras }) => Promise<ResultadoFormularioProposta>;
  valorInicialCentavos?: number;
}) {
  const [valor, setValor] = useState(() => valorInicialCentavos ? (valorInicialCentavos / 100).toFixed(2) : "");
  const [validadeHoras, setValidadeHoras] = useState<ValidadePropostaHoras>(24);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function submeter(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const decimal = Number(valor.replace(",", "."));
    if (!Number.isFinite(decimal) || decimal <= 0) {
      setErro("Digite um valor maior que zero.");
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      const resultado = await enviar({ valorCentavos: Math.round(decimal * 100), validadeHoras });
      if (!resultado.ok) {
        setErro(resultado.mensagem);
        return;
      }
      aoMudar(false);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(open) => { if (!enviando) aoMudar(open); }}>
      <DialogContent className="max-h-[min(90dvh,44rem)] overflow-y-auto sm:max-w-md">
        <form onSubmit={(evento) => void submeter(evento)} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
            <DialogDescription>{descricao}</DialogDescription>
          </DialogHeader>
          <Field data-invalid={erro ? true : undefined}>
            <FieldLabel htmlFor="valor-proposta">Valor da proposta</FieldLabel>
            <InputGroup className="h-11 rounded-md bg-background">
              <InputGroupAddon align="inline-start"><InputGroupText>R$</InputGroupText></InputGroupAddon>
              <InputGroupInput
                id="valor-proposta"
                name="valorCentavos"
                type="number"
                min="1"
                max="100000"
                step="0.01"
                inputMode="decimal"
                autoComplete="off"
                value={valor}
                onChange={(evento) => setValor(evento.target.value)}
                aria-describedby={erro ? "erro-proposta" : "ajuda-proposta"}
                aria-invalid={!!erro}
                required
              />
            </InputGroup>
            <p id="ajuda-proposta" className="text-xs text-tinta-suave">O vendedor recebe o valor e o prazo escolhidos.</p>
            {erro ? <FieldError id="erro-proposta" role="alert">{erro}</FieldError> : null}
          </Field>
          <Field>
            <FieldLabel htmlFor="validade-proposta">Validade</FieldLabel>
            <select
              id="validade-proposta"
              value={validadeHoras}
              onChange={(evento) => setValidadeHoras(Number(evento.target.value) as ValidadePropostaHoras)}
              className="h-11 w-full rounded-md border border-borda-campo bg-background px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <option value={24}>24 horas</option>
              <option value={48}>48 horas</option>
            </select>
          </Field>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" disabled={enviando} onClick={() => aoMudar(false)}>Cancelar</Button>
            <Button type="submit" disabled={enviando}>{enviando ? "Enviando…" : "Enviar proposta"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
