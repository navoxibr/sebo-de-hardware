"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Texto } from "@/components/ui/campo-texto";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { requisitarContaCliente } from "@/lib/api/conta/cliente";
import { useConta } from "@/lib/conta-cliente";
import type { EnderecoConta } from "@/lib/api/conta/contrato";
import { formatarCep } from "@/lib/format";
import { esquemaEndereco, type DadosEndereco } from "@/lib/validacao";

function FormEndereco({ inicial, aoSalvar, ocupado }: { inicial?: EnderecoConta; aoSalvar: (d: DadosEndereco) => Promise<void>; ocupado: boolean }) {
  const [cepMsg, setCepMsg] = useState<string>();
  const { register, handleSubmit, setValue, setFocus, formState: { errors } } = useForm<DadosEndereco>({
    resolver: zodResolver(esquemaEndereco),
    mode: "onTouched",
    defaultValues: inicial ?? { uf: "", complemento: "" },
  });

  async function buscarCep(valor: string) {
    const d = valor.replace(/\D/g, "");
    if (d.length !== 8) return setCepMsg(undefined);
    setCepMsg("Buscando endereço…");
    try {
      const j = (await (await fetch(`https://viacep.com.br/ws/${d}/json/`)).json()) as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
      if (j.erro) return setCepMsg("Não achamos esse CEP. Preencha o endereço à mão.");
      const o = { shouldValidate: true } as const;
      setValue("rua", j.logradouro ?? "", o);
      setValue("bairro", j.bairro ?? "", o);
      setValue("cidade", j.localidade ?? "", o);
      setValue("uf", j.uf ?? "", o);
      setCepMsg(undefined);
      setFocus("numero");
    } catch {
      setCepMsg("Não deu para consultar o CEP agora. Preencha à mão.");
    }
  }

  return (
    <form onSubmit={handleSubmit(aoSalvar)} noValidate className="flex flex-col gap-4">
      <Texto id="end-apelido" rotulo="Nome do endereço" placeholder="Casa, trabalho…" autoComplete="off" erro={errors.apelido?.message} {...register("apelido")} />
      <div>
        <Texto
          id="end-cep"
          rotulo="CEP"
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          erro={errors.cep?.message}
          {...register("cep", {
            onChange: (e) => {
              const v = formatarCep(e.target.value);
              setValue("cep", v, { shouldValidate: !!errors.cep });
              void buscarCep(v);
            },
          })}
        />
        <p aria-live="polite" className="mt-1 text-sm text-tinta-suave">{cepMsg}</p>
      </div>
      <Texto id="end-rua" rotulo="Endereço" autoComplete="address-line1" erro={errors.rua?.message} {...register("rua")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Texto id="end-numero" rotulo="Número" autoComplete="off" erro={errors.numero?.message} {...register("numero")} />
        <Texto id="end-comp" rotulo="Complemento (opcional)" autoComplete="address-line2" {...register("complemento")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-[2fr_2fr_1fr]">
        <Texto id="end-bairro" rotulo="Bairro" erro={errors.bairro?.message} {...register("bairro")} />
        <Texto id="end-cidade" rotulo="Cidade" erro={errors.cidade?.message} {...register("cidade")} />
        <Texto id="end-uf" rotulo="UF" maxLength={2} erro={errors.uf?.message} {...register("uf", { onChange: (e) => setValue("uf", e.target.value.toUpperCase(), { shouldValidate: !!errors.uf }) })} />
      </div>
      <Button type="submit" size="lg" disabled={ocupado}>{ocupado ? "Salvando…" : "Salvar endereço"}</Button>
    </form>
  );
}

export function ListaEnderecos() {
  const enderecos = useConta((s) => s.enderecos);
  const carregando = useConta((s) => s.carregando);
  const carregado = useConta((s) => s.carregado);
  const erroCarga = useConta((s) => s.erro);
  const carregar = useConta((s) => s.carregar);
  const [editando, setEditando] = useState<EnderecoConta | "novo" | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function salvar(dados: DadosEndereco) {
    setOcupado(true);
    try {
      const editandoAtual = editando;
      const caminho = editandoAtual !== "novo" && editandoAtual ? `/api/conta/enderecos/${encodeURIComponent(editandoAtual.id)}` : "/api/conta/enderecos";
      const resposta = await requisitarContaCliente<{ endereco: EnderecoConta }>(caminho, {
        metodo: editandoAtual !== "novo" && editandoAtual ? "PATCH" : "POST",
        corpo: dados,
      });
      useConta.setState((estado) => ({ enderecos: estado.enderecos.some((item) => item.id === resposta.endereco.id)
        ? estado.enderecos.map((item) => item.id === resposta.endereco.id ? resposta.endereco : item)
        : [...estado.enderecos, resposta.endereco] }));
      setEditando(null);
      toast.success("Endereço salvo.");
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível salvar o endereço.");
    } finally {
      setOcupado(false);
    }
  }

  async function remover(id: string) {
    setOcupado(true);
    try {
      await requisitarContaCliente<void>(`/api/conta/enderecos/${encodeURIComponent(id)}`, { metodo: "DELETE" });
      useConta.setState((estado) => ({ enderecos: estado.enderecos.filter((endereco) => endereco.id !== id) }));
      toast.success("Endereço removido.");
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível remover o endereço.");
    } finally {
      setOcupado(false);
    }
  }

  if (!carregado && carregando) return <p role="status">Carregando endereços…</p>;
  if (erroCarga) return <div className="flex flex-col items-start gap-3"><p role="alert">{erroCarga}</p><Button variant="outline" onClick={() => void carregar()}>Tentar novamente</Button></div>;

  return (
    <div className="flex flex-col gap-6">
      {enderecos.length === 0 ? (
        <p className="max-w-[56ch]">Nenhum endereço salvo. Cadastre um para agilizar as próximas compras.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {enderecos.map((e) => (
            <li key={e.id} className="flex flex-col gap-3 rounded-xl border border-border bg-papel p-4">
              <p className="flex items-center gap-2 font-semibold"><MapPin aria-hidden className="size-4 text-petroleo" />{e.apelido}</p>
              <p className="text-sm">{e.rua}, {e.numero}{e.complemento ? ` ${e.complemento}` : ""}<br />{e.bairro}, {e.cidade}/{e.uf} · CEP {e.cep}</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setEditando(e)}><Pencil aria-hidden /> Editar</Button>
                <Button size="sm" variant="ghost" disabled={ocupado} onClick={() => void remover(e.id)}><Trash2 aria-hidden /> Remover</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editando !== null} onOpenChange={(o) => !o && setEditando(null)}>
        <DialogTrigger render={<Button size="lg" className="self-start" onClick={() => setEditando("novo")} />}>
          <Plus aria-hidden /> Novo endereço
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-extrabold">{editando && editando !== "novo" ? "Editar endereço" : "Novo endereço"}</DialogTitle>
          </DialogHeader>
          {editando ? (
            <FormEndereco
              key={editando === "novo" ? "novo" : editando.id}
              inicial={editando === "novo" ? undefined : editando}
              aoSalvar={salvar}
              ocupado={ocupado}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
