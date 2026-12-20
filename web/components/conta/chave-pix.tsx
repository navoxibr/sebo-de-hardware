"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { CarteiraResposta, ChavePixResposta } from "@/lib/carteira/contrato";

type Verificacao = CarteiraResposta["verificacao"];

export function ChavePix({
  chavePix,
  verificacao,
  onCadastrar,
  onConfirmar,
  onConcluida,
}: {
  chavePix: CarteiraResposta["chavePix"];
  verificacao: Verificacao;
  onCadastrar: () => Promise<ChavePixResposta>;
  onConfirmar: (desafioId: string, codigo: string) => Promise<ChavePixResposta>;
  onConcluida: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [desafioId, setDesafioId] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");

  async function aplicarResultado(resultado: ChavePixResposta) {
    if (resultado.estado === "confirmacao_pendente") {
      setDesafioId(resultado.desafioId);
      setCodigo("");
      return;
    }
    setDesafioId(null);
    setErro(null);
    onConcluida();
  }

  async function cadastrar() {
    setBusy(true);
    setErro(null);
    try {
      await aplicarResultado(await onCadastrar());
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível cadastrar a chave Pix.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!desafioId || !/^\d{6}$/.test(codigo)) {
      setErro("Digite o código de 6 números enviado para confirmar a chave.");
      document.getElementById("chave-pix-codigo")?.focus();
      return;
    }
    setBusy(true);
    setErro(null);
    try {
      await aplicarResultado(await onConfirmar(desafioId, codigo));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível confirmar a chave Pix.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="titulo-chave-pix" className="min-w-0">
      <h3 id="titulo-chave-pix" className="text-lg font-semibold">Chave Pix</h3>
      {chavePix ? (
        <div className="mt-3 grid gap-2">
          <p className="text-sm text-tinta-suave">CPF verificado</p>
          <p className="font-semibold tabular-nums" aria-label={`Chave Pix parcialmente ocultada, final ${chavePix.mascarada.slice(-2)}`}>{chavePix.mascarada}</p>
          <p className="text-sm text-tinta-suave">A chave completa não é exibida nesta tela.</p>
        </div>
      ) : (
        <p className="mt-3 max-w-[42ch] text-sm text-tinta-suave">Use o CPF aprovado na sua verificação. A chave completa não aparece na resposta da carteira.</p>
      )}

      {verificacao.status !== "aprovado" || !verificacao.cpfVerificado ? (
        <p className="mt-4 text-sm text-tinta-suave">O cadastro fica disponível após a aprovação da verificação.</p>
      ) : desafioId ? (
        <form className="mt-4 flex flex-col items-start gap-3" onSubmit={confirmar}>
          <FieldGroup>
            <Field data-invalid={Boolean(erro)}>
              <FieldLabel htmlFor="chave-pix-codigo">Código de confirmação</FieldLabel>
              <Input id="chave-pix-codigo" name="codigo" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} aria-invalid={Boolean(erro)} aria-describedby={erro ? "chave-pix-codigo-erro" : "chave-pix-codigo-ajuda"} onChange={(evento) => setCodigo(evento.target.value.replace(/\D/g, "").slice(0, 6))} />
              <FieldDescription id="chave-pix-codigo-ajuda">Digite os 6 números enviados para confirmar a troca.</FieldDescription>
              {erro ? <p id="chave-pix-codigo-erro" className="text-sm text-destructive" role="alert">{erro}</p> : null}
            </Field>
          </FieldGroup>
          <Button type="submit" disabled={busy || codigo.length !== 6}>{busy ? "Confirmando…" : "Confirmar chave Pix"}</Button>
        </form>
      ) : (
        <div className="mt-4 flex flex-col items-start gap-3">
          {erro ? <p role="alert" className="text-sm text-destructive">{erro}</p> : null}
          <Button type="button" variant={chavePix ? "outline" : "default"} disabled={busy} onClick={() => void cadastrar()}>
            {busy ? "Salvando…" : chavePix ? "Confirmar chave Pix novamente" : "Cadastrar CPF como chave Pix"}
          </Button>
        </div>
      )}
    </section>
  );
}
