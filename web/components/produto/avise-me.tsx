"use client";

import { Bell, Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { requisitarContaCliente } from "@/lib/api/conta/cliente";
import { useConta } from "@/lib/conta-cliente";

/** Peça vendida: cadastra e-mail para avisar quando aparecer outra igual. */
export function AviseMe({ slug, modelo }: { slug: string; modelo: string }) {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const emailSalvo = useConta((s) => s.alertas[slug]);
  const [emailConfirmado, setEmailConfirmado] = useState<string>();
  const [ocupado, setOcupado] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setErro("Digite um e-mail válido, como nome@exemplo.com.");
      return;
    }
    setOcupado(true);
    setErro(null);
    try {
      await requisitarContaCliente<{ ok: true }>("/api/alertas", { metodo: "POST", corpo: { slug, email } });
      setEmailConfirmado(email);
      setAberto(false);
      toast.success("Aviso criado. Vamos escrever quando chegar outra peça.");
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível criar o aviso. Tente novamente.");
    } finally {
      setOcupado(false);
    }
  }

  if (emailSalvo || emailConfirmado) {
    const emailAviso = emailSalvo || emailConfirmado;
    return (
      <p className="flex items-center gap-2 rounded-xl bg-sucesso-fundo p-4 text-sm font-medium text-sucesso">
        <Check aria-hidden className="size-4" />
        Vamos avisar em {emailAviso} quando chegar outra igual.
      </p>
    );
  }

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger render={<Button size="lg" className="w-full" />}>
        <Bell aria-hidden /> Avise-me quando chegar outra
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-extrabold">Avise-me</DialogTitle>
          <DialogDescription>
            Deixe seu e-mail e avisamos quando chegar outra {modelo} no estoque.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(evento) => void enviar(evento)} className="flex flex-col gap-4" noValidate>
          <Field data-invalid={erro ? true : undefined}>
            <FieldLabel htmlFor="email-aviso">E-mail</FieldLabel>
            <Input
              id="email-aviso"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              placeholder="nome@exemplo.com"
              aria-invalid={!!erro}
              className="h-11 rounded-xl bg-papel px-4"
            />
            {erro ? <FieldError>{erro}</FieldError> : null}
          </Field>
          <Button type="submit" size="lg" disabled={ocupado}>{ocupado ? "Criando aviso…" : "Criar aviso"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
