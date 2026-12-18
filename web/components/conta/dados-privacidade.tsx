"use client";

import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Texto } from "@/components/ui/campo-texto";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useLoja } from "@/lib/carrinho";

export function DadosConta() {
  const router = useRouter();
  const usuario = useLoja((s) => s.usuario);
  const atualizarNome = useLoja((s) => s.atualizarNome);
  const sair = useLoja((s) => s.sair);
  const [nome, setNome] = useState(usuario?.nome ?? "");
  if (!usuario) return null;

  return (
    <div className="flex max-w-md flex-col gap-6">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          atualizarNome(nome.trim());
          toast.success("Nome salvo.");
        }}
      >
        <Texto id="dados-email" rotulo="E-mail" value={usuario.email} readOnly />
        <Texto id="dados-nome" rotulo="Nome" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />
        <Button type="submit" className="self-start">Salvar nome</Button>
      </form>
      <Button
        variant="outline"
        className="self-start"
        onClick={() => {
          sair();
          router.push("/");
          toast.success("Você saiu.");
        }}
      >
        Sair
      </Button>
    </div>
  );
}

export function PrivacidadeConta() {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);

  function baixar() {
    const { usuario, enderecos, itens, salvos, alertas, pedidos } = useLoja.getState();
    const blob = new Blob([JSON.stringify({ usuario, enderecos, carrinho: itens, salvos, alertas, pedidos }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "meus-dados-sebo-de-hardware.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex max-w-xl flex-col gap-8">
      <section aria-labelledby="baixar" className="flex flex-col gap-2">
        <h3 id="baixar" className="text-lg font-semibold">Baixar meus dados</h3>
        <p>Um arquivo com tudo o que este navegador guarda sobre você: conta, endereços, salvos, alertas e pedidos.</p>
        <Button variant="outline" className="self-start" onClick={baixar}><Download aria-hidden /> Baixar arquivo</Button>
      </section>

      <section aria-labelledby="excluir" className="flex flex-col gap-2 rounded-xl border border-destructive/40 bg-papel p-5">
        <h3 id="excluir" className="text-lg font-semibold">Excluir minha conta</h3>
        <p>Apaga sua conta, endereços, salvos, alertas e pedidos guardados neste navegador. Não dá para desfazer.</p>
        <Dialog open={aberto} onOpenChange={setAberto}>
          <DialogTrigger render={<Button variant="destructive" className="self-start" />}>Excluir conta</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display text-2xl font-extrabold">Excluir sua conta?</DialogTitle>
              <DialogDescription>Todos os dados desta conta neste navegador serão apagados agora. Essa ação não tem volta.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="destructive"
                onClick={() => {
                  useLoja.getState().apagarTudo();
                  setAberto(false);
                  router.push("/");
                  toast.success("Conta excluída. Apagamos os dados deste navegador.");
                }}
              >
                Sim, excluir tudo
              </Button>
              <Button variant="outline" onClick={() => setAberto(false)}>Cancelar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </section>
    </div>
  );
}
