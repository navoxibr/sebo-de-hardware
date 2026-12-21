"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LogoImagem } from "@/components/marca/logo";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function FormularioEntradaEquipe({ destino }: { destino: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const resposta = await fetch("/api/equipe/sessao", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, senha }),
      });
      const corpo = await resposta.json() as { erro?: string };
      if (!resposta.ok) throw new Error(corpo.erro || "Não foi possível entrar.");
      router.replace(destino);
      router.refresh();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível entrar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main id="conteudo" className="mx-auto flex min-h-screen w-full max-w-loja items-start px-4 py-10 md:justify-center md:px-6 md:py-20">
      <section className="w-full max-w-md">
        <LogoImagem className="h-12" />
        <h1 className="mt-8 font-heading text-h1">Acesso da equipe</h1>
        <p className="mt-2 text-tinta-suave">Entre com as credenciais configuradas para este ambiente.</p>
        <form className="mt-7" onSubmit={entrar}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="email-equipe">E-mail</FieldLabel>
              <Input id="email-equipe" name="email" type="email" autoComplete="username" required maxLength={254} value={email} onChange={(evento) => setEmail(evento.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="senha-equipe">Senha</FieldLabel>
              <Input id="senha-equipe" name="senha" type="password" autoComplete="current-password" required maxLength={160} value={senha} onChange={(evento) => setSenha(evento.target.value)} />
            </Field>
          </FieldGroup>
          {erro ? <p role="alert" className="mt-4 text-sm text-destructive">{erro}</p> : null}
          <Button type="submit" className="mt-6 w-full" disabled={enviando}>
            {enviando ? "Verificando…" : "Entrar"}
          </Button>
        </form>
        <p className="mt-5 border-t border-borda pt-4 text-sm text-tinta-suave">Esta área é separada da sessão de cliente. Se você precisa de acesso, fale com a pessoa responsável pela equipe.</p>
      </section>
    </main>
  );
}
