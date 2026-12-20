"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import type { EstadoTicketEquipe } from "@/lib/api/equipe/contrato";

const estados: { value: EstadoTicketEquipe; label: string }[] = [
  { value: "aberto", label: "Aberto" },
  { value: "em_atendimento", label: "Em atendimento" },
  { value: "aguardando_cliente", label: "Aguardando cliente" },
  { value: "resolvido", label: "Resolvido" },
];

export function AtualizarTicket({
  id,
  estadoAtual,
  responsavelAtual,
  responsaveis,
}: {
  id: string;
  estadoAtual: EstadoTicketEquipe;
  responsavelAtual: string | null;
  responsaveis: readonly string[];
}) {
  const router = useRouter();
  const [estado, setEstado] = useState(estadoAtual);
  const [responsavel, setResponsavel] = useState(responsavelAtual ?? "");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [sucesso, setSucesso] = useState("");

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro("");
    setSucesso("");
    setSalvando(true);
    try {
      const resposta = await fetch(`/api/equipe/tickets/${id}/decisao`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ estado, responsavel: responsavel || null }),
      });
      const corpo = await resposta.json() as { erro?: string };
      if (!resposta.ok) throw new Error(corpo.erro || "Não foi possível atualizar o chamado.");
      setSucesso("Chamado atualizado.");
      router.refresh();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível atualizar o chamado.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section aria-labelledby={`titulo-atualizar-${id}`} className="border-t border-borda pt-5">
      <h2 id={`titulo-atualizar-${id}`} className="text-lg font-semibold">Acompanhamento do chamado</h2>
      <form onSubmit={salvar} className="mt-4">
        <FieldGroup>
          <Field><FieldLabel htmlFor={`estado-ticket-${id}`}>Estado</FieldLabel><select id={`estado-ticket-${id}`} value={estado} onChange={(evento) => setEstado(evento.target.value as EstadoTicketEquipe)} className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-foreground text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo">{estados.map((opcao) => <option key={opcao.value} value={opcao.value}>{opcao.label}</option>)}</select></Field>
          <Field><FieldLabel htmlFor={`responsavel-ticket-${id}`}>Responsável</FieldLabel><select id={`responsavel-ticket-${id}`} value={responsavel} onChange={(evento) => setResponsavel(evento.target.value)} className="min-h-11 rounded-md border border-borda-campo bg-papel px-3 text-foreground text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo"><option value="">Sem responsável</option>{responsaveis.map((nome) => <option key={nome} value={nome}>{nome}</option>)}</select></Field>
        </FieldGroup>
        {erro ? <p role="alert" className="mt-3 text-sm text-destructive">{erro}</p> : null}
        {sucesso ? <p role="status" className="mt-3 text-sm text-sucesso">{sucesso}</p> : null}
        <Button type="submit" className="mt-4" disabled={salvando}>{salvando ? "Salvando…" : "Salvar chamado"}</Button>
      </form>
    </section>
  );
}
