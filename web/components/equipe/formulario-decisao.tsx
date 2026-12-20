"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

type Acao = { valor: string; rotulo: string; resultado: string };

export function FormularioDecisaoEquipe({
  endpoint,
  titulo,
  estadoAtual,
  acoes,
  nomeAcao = "acao",
  dadosFixos = {},
}: {
  endpoint: string;
  titulo: string;
  estadoAtual: string;
  acoes: Acao[];
  nomeAcao?: string;
  dadosFixos?: Record<string, unknown>;
}) {
  const router = useRouter();
  const [acao, setAcao] = useState(acoes[0]?.valor ?? "");
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aberto, setAberto] = useState(false);
  const acaoAtual = acoes.find((opcao) => opcao.valor === acao);

  function revisar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro("");
    setSucesso("");
    if (motivo.trim().length < 10) {
      setErro("Explique o motivo em pelo menos 10 caracteres.");
      return;
    }
    setAberto(true);
  }

  async function confirmar() {
    if (!acaoAtual) return;
    setErro("");
    setEnviando(true);
    try {
      const resposta = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...dadosFixos, [nomeAcao]: acao, motivo: motivo.trim() }),
      });
      const corpo = await resposta.json() as { erro?: string; decisao?: { decididaPor?: string }; decisoes?: { decididaPor?: string }[] };
      if (!resposta.ok) throw new Error(corpo.erro || "Não foi possível registrar a decisão.");
      setAberto(false);
      const responsavel = corpo.decisao?.decididaPor || corpo.decisoes?.at(-1)?.decididaPor || "Equipe autorizada";
      setSucesso(`Decisão registrada: ${acaoAtual.rotulo}. Responsável: ${responsavel}.`);
      setMotivo("");
      router.refresh();
    } catch (falha) {
      setAberto(false);
      setErro(falha instanceof Error ? falha.message : "Não foi possível registrar a decisão.");
    } finally {
      setEnviando(false);
    }
  }

  if (!acoes.length) return null;

  return (
    <section aria-labelledby="titulo-decisao" className="border-t border-borda pt-5">
      <h2 id="titulo-decisao" className="text-lg font-semibold">{titulo}</h2>
      <p className="mt-1 text-sm text-tinta-suave">Estado atual: {estadoAtual}. Toda decisão fica no histórico com o nome da pessoa responsável.</p>
      <form onSubmit={revisar} className="mt-4">
        <FieldGroup>
          {acoes.length > 1 ? <Field>
            <FieldLabel htmlFor="acao-equipe">Decisão</FieldLabel>
            <select id="acao-equipe" value={acao} onChange={(evento) => setAcao(evento.target.value)} className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo">
              {acoes.map((opcao) => <option key={opcao.valor} value={opcao.valor}>{opcao.rotulo}</option>)}
            </select>
          </Field> : <p className="text-sm font-medium">Ação disponível: {acoes[0]?.rotulo}</p>}
          <Field>
            <FieldLabel htmlFor="motivo-decisao">Motivo da decisão</FieldLabel>
            <Textarea id="motivo-decisao" value={motivo} onChange={(evento) => setMotivo(evento.target.value)} minLength={10} maxLength={500} required rows={4} placeholder="Descreva o que foi conferido e por que esta decisão se aplica…" />
          </Field>
        </FieldGroup>
        {erro ? <p role="alert" className="mt-3 text-sm text-destructive">{erro}</p> : null}
        {sucesso ? <p role="status" className="mt-3 text-sm text-sucesso">{sucesso}</p> : null}
        <Button type="submit" className="mt-4" disabled={enviando}>{enviando ? "Salvando…" : "Revisar decisão"}</Button>
      </form>
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Confirmar decisão</DialogTitle>
            <DialogDescription>Confira a alteração antes de registrar no histórico da equipe.</DialogDescription>
          </DialogHeader>
          <dl className="grid gap-3 rounded-md border border-borda p-4 text-sm sm:grid-cols-2">
            <div><dt className="text-tinta-suave">Estado atual</dt><dd className="font-medium">{estadoAtual}</dd></div>
            <div><dt className="text-tinta-suave">Depois da decisão</dt><dd className="font-medium">{acaoAtual?.resultado}</dd></div>
            <div className="sm:col-span-2"><dt className="text-tinta-suave">Motivo</dt><dd className="mt-1 break-words">{motivo}</dd></div>
          </dl>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAberto(false)} disabled={enviando}>Voltar</Button>
            <Button type="button" onClick={confirmar} disabled={enviando}>{enviando ? "Salvando…" : "Confirmar decisão"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
