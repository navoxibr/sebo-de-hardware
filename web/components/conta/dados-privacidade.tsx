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

function FormDadosConta({ usuario }: { usuario: UsuarioConta }) {
  const router = useRouter();
  const [nome, setNome] = useState(usuario.nome);
  const [salvando, setSalvando] = useState(false);
  const [saindo, setSaindo] = useState(false);

  async function salvarNome(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setSalvando(true);
    try {
      const atualizado = await requisitarContaCliente<typeof usuario>("/api/conta/perfil", { metodo: "PATCH", corpo: { nome: nome.trim() } });
      useConta.setState({ usuario: atualizado });
      toast.success("Nome salvo.");
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível salvar seu nome.");
    } finally {
      setSalvando(false);
    }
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
      <form className="flex flex-col gap-4" onSubmit={(evento) => void salvarNome(evento)}>
        <Texto id="dados-email" rotulo="E-mail" value={usuario.email} readOnly />
        <Texto id="dados-nome" rotulo="Nome" autoComplete="name" value={nome} onChange={(evento) => setNome(evento.target.value)} />
        <Button type="submit" className="self-start" disabled={salvando}>{salvando ? "Salvando…" : "Salvar nome"}</Button>
      </form>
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
