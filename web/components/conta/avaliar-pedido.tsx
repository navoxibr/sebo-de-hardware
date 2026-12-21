"use client";

import { useRef, useState, type FormEvent } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import type { PedidoElegivelAvaliacao } from "@/lib/api/vendedor-publico";

export function AvaliarPedido({ pedido }: { pedido: PedidoElegivelAvaliacao }) {
  const [nota, setNota] = useState("");
  const [comentario, setComentario] = useState("");
  const [erro, setErro] = useState("");
  const [enviada, setEnviada] = useState(false);
  const grupoNotaRef = useRef<HTMLDivElement>(null);

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!nota) {
      setErro("Escolha uma nota de 1 a 5 estrelas.");
      const primeiraOpcao = grupoNotaRef.current?.querySelector('[role="radio"]');
      if (primeiraOpcao instanceof HTMLElement) primeiraOpcao.focus();
      return;
    }
    setErro("");
    setEnviada(true);
  }

  return (
    <section aria-labelledby="avaliar-pedido-titulo" className="border-t border-border pt-6">
      <h3 id="avaliar-pedido-titulo" className="text-lg font-semibold">Avaliar pedido concluído</h3>
      <p className="mt-1 text-sm text-tinta-suave">Pedido {pedido.numero} · {pedido.produto}</p>
      {enviada ? (
        <p role="status" className="mt-4 rounded-md border border-border bg-superficie-alt p-3 text-sm leading-relaxed">
          Obrigado. Este envio é apenas uma demonstração e não foi salvo nem publicado.
        </p>
      ) : (
        <form onSubmit={enviar} className="mt-4 max-w-xl">
          <FieldGroup>
            <FieldSet>
              <FieldLegend>Como foi a experiência?</FieldLegend>
              <RadioGroup
                ref={grupoNotaRef}
                aria-label="Sua nota para o vendedor"
                aria-invalid={Boolean(erro)}
                aria-describedby={erro ? "avaliacao-nota-ajuda avaliacao-nota-erro" : "avaliacao-nota-ajuda"}
                name="nota"
                value={nota}
                onValueChange={(valor) => setNota(String(valor))}
                className="flex flex-wrap gap-2"
              >
                {[1, 2, 3, 4, 5].map((valor) => (
                  <FieldLabel
                    key={valor}
                    className="flex min-h-12 min-w-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-border px-3 py-2 hover:border-petroleo"
                  >
                    <RadioGroupItem value={String(valor)} aria-label={`${valor} ${valor === 1 ? "estrela" : "estrelas"}`} />
                    <span className="inline-flex items-center gap-1 text-sm">
                      <Star aria-hidden="true" className="size-3.5 text-petroleo" /> {valor}
                    </span>
                  </FieldLabel>
                ))}
              </RadioGroup>
              <FieldDescription id="avaliacao-nota-ajuda" aria-live="polite">
                {nota ? `Nota selecionada: ${nota} ${nota === "1" ? "estrela" : "estrelas"}.` : "Use as setas do teclado para escolher de 1 a 5 estrelas."}
              </FieldDescription>
              {erro ? <p id="avaliacao-nota-erro" role="alert" className="text-sm font-medium text-destructive">{erro}</p> : null}
            </FieldSet>
            <Field>
              <FieldLabel htmlFor="avaliacao-comentario">Comentário (opcional)</FieldLabel>
              <Textarea
                id="avaliacao-comentario"
                name="comentario"
                value={comentario}
                autoComplete="off"
                maxLength={300}
                onChange={(event) => setComentario(event.target.value)}
                aria-describedby="avaliacao-comentario-ajuda"
                rows={4}
              />
              <FieldDescription id="avaliacao-comentario-ajuda">
                {comentario.length}/300 caracteres. Evite incluir dados pessoais.
              </FieldDescription>
            </Field>
            <p className="text-sm leading-relaxed text-tinta-suave">
              Pedido concluído e liberado para avaliação no modo de demonstração. O envio abaixo não será salvo nem publicado.
            </p>
            <Button type="submit">Enviar avaliação de demonstração</Button>
          </FieldGroup>
        </form>
      )}
    </section>
  );
}
