"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Texto } from "@/components/ui/campo-texto";
import { Spinner } from "@/components/ui/spinner";
import { ErroContaCliente } from "@/lib/api/conta/cliente";
import { formatarCpf } from "@/lib/format";
import { cpfValido } from "@/lib/validacao";

export function CadastroConta({ email, aoCadastrar }: {
  email: string;
  aoCadastrar: (cadastro: { nome: string; cpf: string }) => Promise<void>;
}) {
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [erros, setErros] = useState<{ nome?: string; cpf?: string; envio?: string }>({});
  const [ocupado, setOcupado] = useState(false);

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const invalidos = {
      ...(nome.trim().split(/\s+/).length < 2 ? { nome: "Digite nome e sobrenome." } : {}),
      ...(cpfValido(cpf) ? {} : { cpf: "CPF inválido. Confira os 11 números." }),
    };
    setErros(invalidos);
    if (Object.keys(invalidos).length) {
      document.getElementById(invalidos.nome ? "cadastro-nome" : "cadastro-cpf")?.focus();
      return;
    }
    setOcupado(true);
    try {
      await aoCadastrar({ nome: nome.trim(), cpf: cpf.replace(/\D/g, "") });
    } catch (erro) {
      setErros({ envio: erro instanceof ErroContaCliente ? erro.message : "Não foi possível criar sua conta agora. Tente novamente." });
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex max-w-md flex-col gap-5">
      <p>E-mail <strong>{email}</strong> confirmado. Para criar sua conta, informe seu nome e CPF.</p>
      <Texto id="cadastro-nome" rotulo="Nome completo" autoComplete="name" autoFocus value={nome} onChange={(evento) => setNome(evento.target.value)} erro={erros.nome} />
      <Texto
        id="cadastro-cpf"
        rotulo="CPF"
        inputMode="numeric"
        autoComplete="off"
        placeholder="000.000.000-00"
        value={cpf}
        onChange={(evento) => setCpf(formatarCpf(evento.target.value))}
        erro={erros.cpf}
      />
      {erros.envio ? <p role="alert" className="text-sm text-destructive">{erros.envio}</p> : null}
      <Button type="submit" size="lg" disabled={ocupado}>
        {ocupado ? <><Spinner data-icon="inline-start" /> Criando conta…</> : "Criar conta"}
      </Button>
    </form>
  );
}
