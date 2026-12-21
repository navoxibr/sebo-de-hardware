"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Resultado = "reembolso_integral" | "reembolso_parcial" | "sem_reembolso";

function emCentavos(valor: string): number | null {
  const normalizado = valor.trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalizado)) return null;
  const [reais, centavos = ""] = normalizado.split(".");
  return Number(reais) * 100 + Number(centavos.padEnd(2, "0"));
}

const preco = (centavos: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100);
const rotulos: Record<Resultado, string> = {
  reembolso_integral: "Reembolso integral ao comprador",
  reembolso_parcial: "Reembolso parcial ao comprador",
  sem_reembolso: "Liberar o valor retido ao vendedor",
};

export function FormularioDisputa({ id, valorRetido }: { id: string; valorRetido: number }) {
  const router = useRouter();
  const [resultado, setResultado] = useState<Resultado>("reembolso_integral");
  const [valor, setValor] = useState((valorRetido / 100).toFixed(2));
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [aberto, setAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const reembolso = resultado === "reembolso_integral" ? valorRetido : resultado === "reembolso_parcial" ? emCentavos(valor) : 0;

  function revisar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro("");
    setSucesso("");
    if (motivo.trim().length < 10) {
      setErro("Explique o motivo em pelo menos 10 caracteres.");
      return;
    }
    if (resultado === "reembolso_parcial" && (reembolso === null || reembolso <= 0 || reembolso > valorRetido)) {
      setErro(`Informe um valor entre R$ 0,01 e ${preco(valorRetido)}.`);
      return;
    }
    setAberto(true);
  }

  async function confirmar() {
    setErro("");
    setEnviando(true);
    const body = {
      resultado,
      ...(resultado === "reembolso_parcial" ? { valorReembolsoCentavos: reembolso } : {}),
      motivo: motivo.trim(),
    };
    try {
      const resposta = await fetch(`/api/equipe/disputas/${id}/decisao`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const corpo = await resposta.json() as { erro?: string; decisao?: { decididaPor?: string } };
      if (!resposta.ok) throw new Error(corpo.erro || "Não foi possível registrar a decisão.");
      setAberto(false);
      setSucesso(`Decisão registrada por ${corpo.decisao?.decididaPor || "equipe autorizada"}.`);
      setMotivo("");
      router.refresh();
    } catch (falha) {
      setAberto(false);
      setErro(falha instanceof Error ? falha.message : "Não foi possível registrar a decisão.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby="titulo-resolucao" className="border-t border-borda pt-5">
      <h2 id="titulo-resolucao" className="text-lg font-semibold">Registrar resolução</h2>
      <p className="mt-1 text-sm text-tinta-suave">Valor retido informado pelo contrato: <strong className="tabular-nums text-foreground">{preco(valorRetido)}</strong>. A API precisa validar novamente esse valor.</p>
      <form onSubmit={revisar} className="mt-4">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="resultado-disputa">Resolução</FieldLabel>
            <select id="resultado-disputa" value={resultado} onChange={(evento) => setResultado(evento.target.value as Resultado)} className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo">
              {Object.entries(rotulos).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          {resultado === "reembolso_parcial" ? <Field>
            <FieldLabel htmlFor="valor-reembolso">Valor do reembolso (R$)</FieldLabel>
            <Input id="valor-reembolso" name="valor-reembolso" type="number" inputMode="decimal" min="0.01" max={(valorRetido / 100).toFixed(2)} step="0.01" value={valor} onChange={(evento) => setValor(evento.target.value)} />
          </Field> : null}
          <Field>
            <FieldLabel htmlFor="motivo-resolucao">Motivo da resolução</FieldLabel>
            <Textarea id="motivo-resolucao" value={motivo} onChange={(evento) => setMotivo(evento.target.value)} minLength={10} maxLength={500} required rows={4} placeholder="Explique quais evidências e regras sustentam a decisão…" />
          </Field>
        </FieldGroup>
        {erro ? <p role="alert" className="mt-3 text-sm text-destructive">{erro}</p> : null}
        {sucesso ? <p role="status" className="mt-3 text-sm text-sucesso">{sucesso}</p> : null}
        <Button type="submit" className="mt-4">Revisar resolução</Button>
      </form>
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Confirmar resolução</DialogTitle><DialogDescription>Revise o valor do pedido e o resultado antes de registrar.</DialogDescription></DialogHeader>
          <dl className="grid gap-3 rounded-md border border-borda p-4 text-sm sm:grid-cols-2">
            <div><dt className="text-tinta-suave">Valor retido</dt><dd className="mt-1 tabular-nums font-medium">{preco(valorRetido)}</dd></div>
            <div><dt className="text-tinta-suave">Reembolso ao comprador</dt><dd className="mt-1 tabular-nums font-medium">{preco(reembolso ?? 0)}</dd></div>
            <div className="sm:col-span-2"><dt className="text-tinta-suave">Resultado</dt><dd className="mt-1 font-medium">{rotulos[resultado]}</dd></div>
            <div className="sm:col-span-2"><dt className="text-tinta-suave">Motivo</dt><dd className="mt-1 break-words">{motivo}</dd></div>
          </dl>
          <DialogFooter><Button type="button" variant="outline" onClick={() => setAberto(false)} disabled={enviando}>Voltar</Button><Button type="button" onClick={confirmar} disabled={enviando}>{enviando ? "Salvando…" : "Confirmar resolução"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
