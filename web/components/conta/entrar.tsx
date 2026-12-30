"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Texto } from "@/components/ui/campo-texto";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { requisitarContaCliente, ErroContaCliente } from "@/lib/api/conta/cliente";
import type { ResumoConta, UsuarioConta } from "@/lib/api/conta/contrato";
import { useConta } from "@/lib/conta-cliente";
import { useLoja } from "@/lib/carrinho";
import { mesclarCarrinhoCliente } from "@/lib/carrinho-cliente";
import { CadastroConta } from "@/components/conta/cadastro";
import { useHidratado } from "@/hooks/use-hidratado";

type Etapa = "email" | "codigo" | "cadastro";
type Desafio = { challengeId: string; expiresInSeconds: number; resendAfterSeconds: number };
type ResultadoLogin = { usuario: UsuarioConta; conta: ResumoConta };

const dadosLegados = () => {
  const loja = useLoja.getState();
  return loja.contaMigrada ? {} : loja.dadosLegadosConta();
};

function destinoSeguro(valor: string | null): string {
  if (!valor || !valor.startsWith("/") || valor.startsWith("//") || valor.includes("\\") || /[\r\n]/.test(valor)) {
    return "/conta/pedidos";
  }
  return valor;
}

function mensagem(erro: unknown, alternativa: string): string {
  return erro instanceof ErroContaCliente ? erro.message : alternativa;
}

export function Entrar() {
  const volta = destinoSeguro(useSearchParams().get("volta"));
  const definirConta = useConta((s) => s.definir);
  const lojaHidratada = useHidratado();
  const [email, setEmail] = useState("");
  const [erroEmail, setErroEmail] = useState<string>();
  const [etapa, setEtapa] = useState<Etapa>("email");
  const [desafio, setDesafio] = useState<Desafio>();
  const [codigo, setCodigo] = useState("");
  const [erroCodigo, setErroCodigo] = useState<string>();
  const [focoCodigo, setFocoCodigo] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [agora, setAgora] = useState(0);
  const [expiraEm, setExpiraEm] = useState(0);
  const [reenviarEm, setReenviarEm] = useState(0);
  const [limiteAte, setLimiteAte] = useState(0);

  useEffect(() => {
    if (etapa !== "codigo" && limiteAte <= Date.now()) return;
    const timer = window.setInterval(() => {
      const atual = Date.now();
      setAgora(atual);
      if (etapa !== "codigo" && atual >= limiteAte) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [etapa, limiteAte]);

  useEffect(() => {
    if (focoCodigo > 0) document.querySelector<HTMLInputElement>('input[aria-label="Código de 6 números"]')?.focus({ preventScroll: true });
  }, [focoCodigo]);

  const segundosReenvio = Math.max(0, Math.ceil((reenviarEm - agora) / 1000));
  const segundosExpiracao = Math.max(0, Math.ceil((expiraEm - agora) / 1000));
  const segundosLimite = Math.max(0, Math.ceil((limiteAte - agora) / 1000));

  async function enviarEmail(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const emailLimpo = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(emailLimpo)) {
      setErroEmail("Digite um e-mail válido, como nome@exemplo.com.");
      return;
    }
    setOcupado(true);
    setErroEmail(undefined);
    try {
      const resposta = await requisitarContaCliente<Desafio>("/api/sessao/codigo", {
        metodo: "POST",
        corpo: { email: emailLimpo },
      });
      setEmail(emailLimpo);
      setDesafio(resposta);
      setAgora(Date.now());
      setExpiraEm(Date.now() + resposta.expiresInSeconds * 1000);
      setReenviarEm(Date.now() + resposta.resendAfterSeconds * 1000);
      setEtapa("codigo");
    } catch (erro) {
      setErroEmail(mensagem(erro, "Não foi possível enviar o código. Tente novamente."));
      if (erro instanceof ErroContaCliente && erro.retryAfterSeconds) {
        setLimiteAte(Date.now() + erro.retryAfterSeconds * 1000);
      }
    } finally {
      setOcupado(false);
    }
  }

  async function concluirEntrada(conta: ResumoConta) {
    definirConta(conta);
    useLoja.getState().concluirMigracaoConta();
    toast.success("Você entrou.");
    try {
      await mesclarCarrinhoCliente();
    } catch {
      toast.error("Você entrou, mas não foi possível mesclar o carrinho agora. Tente atualizar o carrinho.");
    }
    window.location.replace(volta);
  }

  async function cadastrar(cadastro: { nome: string; cpf: string }) {
    const resultado = await requisitarContaCliente<ResultadoLogin>("/api/sessao/cadastro", {
      metodo: "POST",
      corpo: { cadastro, dadosLegados: dadosLegados() },
    });
    await concluirEntrada(resultado.conta);
  }

  async function verificar(valor: string) {
    if (!desafio || ocupado || valor.length !== 6) return;
    setOcupado(true);
    setErroCodigo(undefined);
    try {
      const resultado = await requisitarContaCliente<ResultadoLogin | { cadastroPendente: true }>("/api/sessao/verificar", {
        metodo: "POST",
        corpo: { email, challengeId: desafio.challengeId, codigo: valor, dadosLegados: dadosLegados() },
      });
      if ("cadastroPendente" in resultado) {
        setEtapa("cadastro");
        return;
      }
      await concluirEntrada(resultado.conta);
    } catch (erro) {
      setErroCodigo(mensagem(erro, "Não foi possível confirmar o código. Tente novamente."));
      setCodigo("");
      if (erro instanceof ErroContaCliente && erro.retryAfterSeconds) {
        setLimiteAte(Date.now() + erro.retryAfterSeconds * 1000);
      }
      setFocoCodigo((atual) => atual + 1);
    } finally {
      setOcupado(false);
    }
  }

  async function reenviar() {
    if (!desafio || segundosReenvio > 0 || segundosLimite > 0 || ocupado) return;
    setOcupado(true);
    setErroCodigo(undefined);
    try {
      const resposta = await requisitarContaCliente<Desafio>("/api/sessao/codigo", {
        metodo: "POST",
        corpo: { email, challengeId: desafio.challengeId },
      });
      setDesafio(resposta);
      setCodigo("");
      setAgora(Date.now());
      setExpiraEm(Date.now() + resposta.expiresInSeconds * 1000);
      setReenviarEm(Date.now() + resposta.resendAfterSeconds * 1000);
      toast.success("Enviamos outro código para seu e-mail.");
    } catch (erro) {
      setErroCodigo(mensagem(erro, "Não foi possível reenviar o código."));
      if (erro instanceof ErroContaCliente && erro.retryAfterSeconds) {
        setLimiteAte(Date.now() + erro.retryAfterSeconds * 1000);
      }
    } finally {
      setOcupado(false);
    }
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
          onChange={(evento) => setEmail(evento.target.value)}
          erro={erroEmail}
        />
        <Button type="submit" size="lg" disabled={ocupado || segundosLimite > 0 || !lojaHidratada}>
          {ocupado ? <><Spinner data-icon="inline-start" /> Enviando…</> : !lojaHidratada ? "Preparando…" : segundosLimite ? `Tente novamente em ${segundosLimite}s` : "Enviar código"}
        </Button>
        <p className="text-sm text-tinta-suave">Sem senha: mandamos um código de 6 números para o seu e-mail.</p>
      </form>
    );
  }

  if (etapa === "cadastro") return <CadastroConta email={email} aoCadastrar={cadastrar} />;

  return (
    <div className="flex max-w-md flex-col gap-5">
      <p>Enviamos um código para <strong>{email}</strong>. Digite os 6 números.</p>
      <div className="flex flex-col gap-2">
        <InputOTP
          maxLength={6}
          value={codigo}
          onChange={(valor) => {
            setCodigo(valor);
            setErroCodigo(undefined);
          }}
          onComplete={(valor) => void verificar(valor)}
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label="Código de 6 números"
          aria-invalid={!!erroCodigo}
          autoFocus
          disabled={ocupado || segundosExpiracao === 0 || segundosLimite > 0}
        >
          <InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((indice) => (
              <InputOTPSlot key={indice} index={indice} className="size-12 text-lg" />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <div aria-live="polite" aria-atomic="true">
          {erroCodigo ? <p className="text-sm text-destructive">{erroCodigo}</p> : null}
          {!erroCodigo && segundosExpiracao === 0 ? <p className="text-sm text-destructive">Esse código venceu. Peça outro para continuar.</p> : null}
          {!erroCodigo && segundosLimite > 0 ? <p className="text-sm text-tinta-suave">Aguarde {segundosLimite}s antes de tentar de novo.</p> : null}
        </div>
      </div>
      <p className="text-sm text-tinta-suave" aria-live="polite">
        {segundosExpiracao > 0 ? `O código vence em ${Math.floor(segundosExpiracao / 60)}:${String(segundosExpiracao % 60).padStart(2, "0")}.` : "Peça um novo código para continuar."}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" disabled={ocupado || segundosReenvio > 0 || segundosLimite > 0} onClick={() => void reenviar()}>
          {ocupado ? "Aguarde…" : segundosLimite > 0 ? `Tente em ${segundosLimite}s` : segundosReenvio > 0 ? `Reenviar em ${segundosReenvio}s` : "Reenviar código"}
        </Button>
        <Button variant="ghost" disabled={ocupado} onClick={() => { setEtapa("email"); setCodigo(""); setErroCodigo(undefined); setDesafio(undefined); }}>
          Usar outro e-mail
        </Button>
      </div>
    </div>
  );
}
