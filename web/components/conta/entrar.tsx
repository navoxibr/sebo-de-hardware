"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Texto } from "@/components/ui/campo-texto";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useLoja } from "@/lib/carrinho";

/** Código de demonstração: sem backend de e-mail, aceitamos só este. */
const CODIGO_DEMO = "123456";

function destinoSeguro(v: string | null) {
  return v && v.startsWith("/") && !v.startsWith("//") ? v : "/conta/pedidos";
}

export function Entrar() {
  const router = useRouter();
  const volta = destinoSeguro(useSearchParams().get("volta"));
  const entrar = useLoja((s) => s.entrar);
  const [email, setEmail] = useState("");
  const [erroEmail, setErroEmail] = useState<string>();
  const [etapa, setEtapa] = useState<"email" | "codigo">("email");
  const [codigo, setCodigo] = useState("");
  const [erroCodigo, setErroCodigo] = useState<string>();

  function enviarEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setErroEmail("Digite um e-mail válido, como nome@exemplo.com.");
      return;
    }
    setErroEmail(undefined);
    setEtapa("codigo");
  }

  function verificar(valor: string) {
    if (valor !== CODIGO_DEMO) {
      setErroCodigo("Código incorreto. Confira os 6 números e tente de novo.");
      setCodigo("");
      return;
    }
    entrar(email.trim().toLowerCase());
    toast.success("Você entrou.");
    router.replace(volta);
  }

  if (etapa === "email") {
    return (
      <form onSubmit={enviarEmail} noValidate className="flex max-w-md flex-col gap-5">
        <Texto
          id="email-login"
          rotulo="E-mail"
          type="email"
          autoComplete="email"
          spellCheck={false}
          placeholder="nome@exemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          erro={erroEmail}
        />
        <Button type="submit" size="lg">Enviar código</Button>
        <p className="text-sm text-tinta-suave">Sem senha: mandamos um código de 6 números para o seu e-mail.</p>
      </form>
    );
  }

  return (
    <div className="flex max-w-md flex-col gap-5">
      <p>
        Enviamos um código para <strong>{email}</strong>. Digite os 6 números.
      </p>
      <div className="flex flex-col gap-2">
        <InputOTP
          maxLength={6}
          value={codigo}
          onChange={(v) => {
            setCodigo(v);
            setErroCodigo(undefined);
          }}
          onComplete={verificar}
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label="Código de 6 números"
          aria-invalid={!!erroCodigo}
          autoFocus
        >
          <InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <InputOTPSlot key={i} index={i} className="size-12 text-lg" />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <div aria-live="polite">{erroCodigo ? <p className="text-sm text-destructive">{erroCodigo}</p> : null}</div>
      </div>
      <p className="text-sm text-tinta-suave">Ambiente de demonstração: use o código {CODIGO_DEMO}.</p>
      <Button variant="ghost" className="self-start" onClick={() => { setEtapa("email"); setCodigo(""); setErroCodigo(undefined); }}>
        Usar outro e-mail
      </Button>
    </div>
  );
}
