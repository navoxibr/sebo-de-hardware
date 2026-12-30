"use client";

import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Texto } from "@/components/ui/campo-texto";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { requisitarContaCliente } from "@/lib/api/conta/cliente";
import type { UsuarioConta } from "@/lib/api/conta/contrato";
import { useConta } from "@/lib/conta-cliente";
import { useLoja } from "@/lib/carrinho";
import { formatarCpf, mascararCpf } from "@/lib/format";
import { cpfValido } from "@/lib/validacao";

function FormDadosConta({ usuario }: { usuario: UsuarioConta }) {
  const router = useRouter();
  const [nome, setNome] = useState(usuario.nome);
  const [cpf, setCpf] = useState(usuario.cpf ?? "");
  const [erroCpf, setErroCpf] = useState<string>();
  const [salvando, setSalvando] = useState(false);
  const [saindo, setSaindo] = useState(false);

  const cpfFixo = Boolean(usuario.cpfVerificado || usuario.cpfCadastrado);

  async function salvarPerfil(ativarModoVendedor = false) {
    const cpfLimpo = cpf.replace(/\D/g, "");
    if (!nome.trim() && !cpfLimpo && !ativarModoVendedor) {
      toast.error("Digite um nome ou CPF para salvar seus dados.");
      return;
    }
    if (ativarModoVendedor && !cpfLimpo) {
      setErroCpf("Informe seu CPF para começar a verificação de vendedor.");
      document.getElementById("dados-cpf")?.focus();
      return;
    }
    if (cpfLimpo && !cpfFixo && !cpfValido(cpfLimpo)) {
      setErroCpf("CPF inválido. Confira os 11 números.");
      document.getElementById("dados-cpf")?.focus();
      return;
    }
    setSalvando(true);
    setErroCpf(undefined);
    try {
      const atualizado = await requisitarContaCliente<UsuarioConta>("/api/conta/perfil", {
        metodo: "PATCH",
        corpo: {
          ...(nome.trim() ? { nome: nome.trim() } : {}),
          ...(cpfLimpo && !cpfFixo ? { cpf: cpfLimpo } : {}),
          ...(ativarModoVendedor ? { modoVendedor: true } : {}),
        },
      });
      useConta.setState({ usuario: atualizado });
      if (ativarModoVendedor) {
        toast.success("Modo vendedor ativado.");
        router.push("/conta/verificacao");
      } else {
        toast.success("Dados salvos.");
      }
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message : "Não foi possível salvar seus dados.";
      if (/cpf/i.test(mensagem)) {
        setErroCpf(mensagem);
        document.getElementById("dados-cpf")?.focus();
      } else {
        toast.error(mensagem);
      }
    } finally {
      setSalvando(false);
    }
  }

  function salvar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    void salvarPerfil();
  }

  async function sair() {
    setSaindo(true);
    try {
      await requisitarContaCliente<void>("/api/sessao", { metodo: "DELETE" });
      useConta.getState().limpar();
      router.push("/");
      toast.success("Você saiu.");
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível encerrar a sessão.");
    } finally {
      setSaindo(false);
    }
  }

  return (
    <div className="flex max-w-md flex-col gap-6">
      <form className="flex flex-col gap-4" onSubmit={salvar}>
        <Texto id="dados-email" name="email" rotulo="E-mail" value={usuario.email} readOnly />
        <Texto id="dados-nome" name="nome" rotulo="Nome" autoComplete="name" value={nome} onChange={(evento) => setNome(evento.target.value)} />
        <div>
          <Texto
            id="dados-cpf"
            name="cpf"
            rotulo="CPF"
            inputMode="numeric"
            autoComplete="off"
            placeholder="000.000.000-00"
            value={cpfFixo ? (usuario.cpf ?? mascararCpf(cpf)) : cpf}
            readOnly={cpfFixo}
            aria-invalid={Boolean(erroCpf)}
            aria-describedby={erroCpf ? "dados-cpf-erro" : "dados-cpf-ajuda"}
            onChange={(evento) => { setCpf(formatarCpf(evento.target.value)); setErroCpf(undefined); }}
            onBlur={() => { if (!cpfFixo && cpf && !cpfValido(cpf)) setErroCpf("CPF inválido. Confira os 11 números."); }}
            erro={erroCpf}
          />
          {!erroCpf ? (
            <p id="dados-cpf-ajuda" className="mt-1 text-sm text-tinta-suave">
              {usuario.cpfVerificado ? "CPF verificado. O número completo fica oculto." : cpfFixo ? "CPF cadastrado. Para trocar, fale com o suporte." : "Usamos o CPF para verificar sua conta de vendedor."}
            </p>
          ) : null}
        </div>
        <Button type="submit" className="self-start" disabled={salvando}>{salvando ? "Salvando…" : "Salvar dados"}</Button>
      </form>
      <section aria-labelledby="vender-conta" className="flex max-w-md flex-col items-start gap-2 border-t border-border pt-5">
        <h3 id="vender-conta" className="text-lg font-semibold">Venda suas peças</h3>
        <p className="text-sm text-tinta-suave">Ative o modo vendedor nesta conta. Para publicar e receber saques, sua identidade precisa ser aprovada.</p>
        <Button type="button" variant={usuario.modoVendedor ? "outline" : "default"} disabled={salvando || Boolean(usuario.cpfVerificado && usuario.modoVendedor)} onClick={() => {
          if (usuario.modoVendedor) router.push("/conta/verificacao");
          else void salvarPerfil(true);
        }}>
          {usuario.cpfVerificado && usuario.modoVendedor ? "Verificação aprovada" : usuario.modoVendedor ? "Continuar verificação" : salvando ? "Ativando…" : "Quero vender"}
        </Button>
      </section>
      <Button variant="outline" className="self-start" disabled={saindo} onClick={() => void sair()}>
        {saindo ? "Saindo…" : "Sair"}
      </Button>
    </div>
  );
}

export function DadosConta() {
  const usuario = useConta((s) => s.usuario);
  const carregando = useConta((s) => s.carregando);
  const erro = useConta((s) => s.erro);
  const carregar = useConta((s) => s.carregar);
  if (erro) return <div className="flex flex-col items-start gap-3"><p role="alert">{erro}</p><Button variant="outline" onClick={() => void carregar()}>Tentar novamente</Button></div>;
  if (!usuario) return <p role="status">{carregando ? "Carregando seus dados…" : "Carregando sua sessão…"}</p>;
  return <FormDadosConta key={usuario.id} usuario={usuario} />;
}

export function PrivacidadeConta() {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [baixando, setBaixando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string>();

  async function baixar() {
    setBaixando(true);
    try {
      const resposta = await fetch("/api/conta/exportar", { cache: "no-store", credentials: "same-origin" });
      if (!resposta.ok) {
        const dados = await resposta.json().catch(() => null) as { erro?: string } | null;
        throw new Error(dados?.erro ?? "Não foi possível exportar seus dados.");
      }
      const blob = await resposta.blob();
      const url = URL.createObjectURL(blob);
      const ancora = document.createElement("a");
      ancora.href = url;
      ancora.download = "meus-dados-sebo-de-hardware.json";
      ancora.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Seu arquivo de dados está pronto.");
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível exportar seus dados.");
    } finally {
      setBaixando(false);
    }
  }

  async function excluir() {
    setExcluindo(true);
    setErroExclusao(undefined);
    try {
      await requisitarContaCliente<void>("/api/conta", { metodo: "DELETE" });
      useConta.getState().limpar();
      useLoja.getState().apagarTudo();
      setAberto(false);
      router.replace("/");
      toast.success("Conta excluída.");
    } catch (erro) {
      setErroExclusao(erro instanceof Error ? erro.message : "Não foi possível excluir a conta.");
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-8">
      <section aria-labelledby="baixar" className="flex flex-col gap-2">
        <h3 id="baixar" className="text-lg font-semibold">Baixar meus dados</h3>
        <p>Um arquivo com os dados de conta que estão no Sebo de Hardware.</p>
        <Button variant="outline" className="self-start" disabled={baixando} onClick={() => void baixar()}>
          <Download aria-hidden /> {baixando ? "Preparando arquivo…" : "Baixar arquivo"}
        </Button>
      </section>

      <section aria-labelledby="excluir" className="flex flex-col gap-2 rounded-xl border border-destructive/40 bg-papel p-5">
        <h3 id="excluir" className="text-lg font-semibold">Excluir minha conta</h3>
        <p>Você perderá acesso aos dados da conta. A exclusão pode ser bloqueada por pedidos ou disputas em aberto.</p>
        <Dialog open={aberto} onOpenChange={(valor) => { if (!excluindo) { setAberto(valor); if (!valor) setErroExclusao(undefined); } }}>
          <DialogTrigger render={<Button variant="destructive" className="self-start" />}>Excluir conta</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display text-2xl font-extrabold">Excluir sua conta?</DialogTitle>
              <DialogDescription>A exclusão remove seus dados da conta e não pode ser desfeita.</DialogDescription>
            </DialogHeader>
            {erroExclusao ? <p role="alert" className="text-sm text-destructive">{erroExclusao}</p> : null}
            <div className="flex flex-wrap gap-3">
              <Button variant="destructive" disabled={excluindo} onClick={() => void excluir()}>
                {excluindo ? "Excluindo…" : "Sim, excluir conta"}
              </Button>
              <Button variant="outline" disabled={excluindo} onClick={() => setAberto(false)}>Cancelar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </section>
    </div>
  );
}
