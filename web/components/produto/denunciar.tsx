"use client";

import { useState } from "react";
import { Flag, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet, FieldTitle } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";

const motivos = [
  { valor: "informacao-incorreta", titulo: "Informação incorreta" },
  { valor: "anuncio-duplicado", titulo: "Anúncio duplicado" },
  { valor: "item-indisponivel", titulo: "Peça indisponível" },
  { valor: "outro", titulo: "Outro motivo" },
] as const;

type EstadoEnvio = "formulario" | "enviando" | "enviado";

const ERRO_ENVIO = "Não foi possível enviar a denúncia agora. Tente novamente mais tarde.";

export function Denunciar({ anuncioId, nomeAnuncio }: { anuncioId: string; nomeAnuncio: string }) {
  const [aberto, setAberto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [estado, setEstado] = useState<EstadoEnvio>("formulario");
  const [persistida, setPersistida] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  function mudarAbertura(novoEstado: boolean) {
    setAberto(novoEstado);
    if (!novoEstado) {
      setMotivo("");
      setDescricao("");
      setEstado("formulario");
      setErro(null);
    }
  }

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!motivo) {
      setErro("Escolha um motivo para continuar.");
      requestAnimationFrame(() => document.getElementById("motivo-denuncia")?.focus());
      return;
    }

    setErro(null);
    setEstado("enviando");
    try {
      const resposta = await fetch("/api/anuncios/denuncia", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ anuncioId, motivo, descricao: descricao.trim() }),
      });
      const dados = await resposta.json() as { erro?: string; persistida?: boolean };
      if (!resposta.ok) {
        setEstado("formulario");
        setErro(resposta.status < 500 && dados.erro ? dados.erro : ERRO_ENVIO);
        return;
      }
      setPersistida(dados.persistida === true);
      setEstado("enviado");
    } catch {
      setEstado("formulario");
      setErro(ERRO_ENVIO);
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={mudarAbertura}>
      <DialogTrigger render={<Button type="button" variant="ghost" size="sm" className="text-tinta-suave" />}>
        <Flag aria-hidden="true" /> Denunciar anúncio
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain origin-center duration-200 motion-reduce:animate-none motion-reduce:duration-0 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl font-extrabold">Denunciar anúncio</DialogTitle>
          <DialogDescription>
            Conte o que precisa ser analisado em “{nomeAnuncio}”. O vendedor não verá seus dados pessoais.
          </DialogDescription>
        </DialogHeader>

        {estado === "enviado" ? (
          <div role="status" aria-live="polite" className="rounded-lg bg-sucesso-fundo p-4 text-sm text-sucesso">
            <p className="font-semibold">{persistida ? "Denúncia enviada." : "Relato enviado no modo de demonstração."}</p>
            <p className="mt-1">{persistida ? "Nossa equipe vai analisar o anúncio." : "O registro não foi salvo nem encaminhado para análise."}</p>
            <DialogFooter className="mt-4">
              <Button type="button" onClick={() => mudarAbertura(false)}>Fechar</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
            <FieldSet>
              <FieldLegend>Motivo da denúncia</FieldLegend>
              <RadioGroup
                id="motivo-denuncia"
                tabIndex={-1}
                aria-label="Motivo da denúncia"
                aria-invalid={erro === "Escolha um motivo para continuar."}
                value={motivo}
                onValueChange={(valor) => {
                  setMotivo(valor);
                  setErro(null);
                }}
                className="gap-2"
              >
                {motivos.map((opcao, index) => (
                  <FieldLabel key={opcao.valor} htmlFor={`motivo-denuncia-${index}`} className="flex-row items-center gap-3 rounded-lg border border-border px-3 py-2.5">
                    <RadioGroupItem id={`motivo-denuncia-${index}`} value={opcao.valor} />
                    <FieldContent><FieldTitle>{opcao.titulo}</FieldTitle></FieldContent>
                  </FieldLabel>
                ))}
              </RadioGroup>
              {erro === "Escolha um motivo para continuar." ? <FieldError>{erro}</FieldError> : null}
            </FieldSet>

            <Field>
              <FieldLabel htmlFor="descricao-denuncia">Descrição (opcional)</FieldLabel>
              <Textarea
                id="descricao-denuncia"
                name="descricao"
                autoComplete="off"
                maxLength={1000}
                rows={4}
                placeholder="Explique o que chamou sua atenção…"
                value={descricao}
                onChange={(event) => setDescricao(event.target.value)}
                disabled={estado === "enviando"}
              />
              <FieldDescription>Não inclua CPF, e-mail ou endereço no relato.</FieldDescription>
            </Field>

            {erro && erro !== "Escolha um motivo para continuar." ? (
              <p role="alert" aria-live="polite" className="text-sm text-destructive">{erro}</p>
            ) : null}

            <DialogFooter>
              <Button type="submit" disabled={estado === "enviando"}>
                {estado === "enviando" ? <><LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> Enviando…</> : "Enviar denúncia"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
