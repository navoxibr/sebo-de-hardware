"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MoreHorizontal, Pause, Pencil, Play, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { respostaAnunciosContaSchema, type AcaoAnuncioConta, type RespostaAnunciosConta, type ResumoAnuncioConta } from "@/lib/anuncios/conta";

type Filtro = "todos" | "ativos" | "encerrados";
const STATUS: Record<ResumoAnuncioConta["status"], string> = {
  rascunho: "Rascunho", em_revisao: "Em revisão", publicado: "Publicado", pausado: "Pausado",
  reservado: "Reservado", vendido: "Vendido", encerrado: "Encerrado",
};

function pertenceAoFiltro(anuncio: ResumoAnuncioConta, filtro: Filtro) {
  if (filtro === "todos") return true;
  if (filtro === "encerrados") return anuncio.status === "encerrado" || anuncio.status === "vendido";
  return anuncio.status !== "encerrado" && anuncio.status !== "vendido";
}

async function acionar(id: string, acao: AcaoAnuncioConta) {
  const resposta = await fetch(`/api/conta/anuncios/${encodeURIComponent(id)}`, {
    method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(acao), cache: "no-store",
  });
  const corpo = await resposta.json() as { erro?: string };
  if (!resposta.ok) throw new Error(corpo.erro ?? "Não foi possível atualizar este anúncio.");
  return corpo;
}

export function AnunciosConta() {
  const regiaoAnuncios = useRef<HTMLElement>(null);
  const [dados, setDados] = useState<RespostaAnunciosConta | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [encerrar, setEncerrar] = useState<ResumoAnuncioConta | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const resposta = await fetch("/api/conta/anuncios", { cache: "no-store" });
      const corpo = await resposta.json() as unknown;
      if (!resposta.ok) throw new Error(typeof corpo === "object" && corpo !== null && "erro" in corpo && typeof corpo.erro === "string" ? corpo.erro : "Não foi possível carregar seus anúncios.");
      const validado = respostaAnunciosContaSchema.safeParse(corpo);
      if (!validado.success) throw new Error("A resposta de anúncios está incompleta. Tente novamente.");
      setErro(null);
      setDados(validado.data);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível carregar seus anúncios.");
    }
  }, []);

  useEffect(() => { void Promise.resolve().then(() => carregar()); }, [carregar]);

  const anuncios = useMemo(() => (dados?.anuncios ?? []).filter((anuncio) => pertenceAoFiltro(anuncio, filtro)), [dados, filtro]);

  async function mudar(anuncio: ResumoAnuncioConta, acao: AcaoAnuncioConta, reversivel = false) {
    setOcupado(anuncio.id);
    setAviso(null);
    try {
      await acionar(anuncio.id, acao);
      const retomado = acao.acao === "retomar";
      await carregar();
      setAviso(retomado ? "Anúncio retomado." : acao.acao === "pausar" ? "Anúncio pausado." : acao.acao === "encerrar" ? "Anúncio encerrado." : "Alterações salvas.");
      if (reversivel) toast.success("Anúncio pausado.", { action: { label: "Desfazer", onClick: () => void mudar(anuncio, { acao: "retomar" }) } });
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível atualizar este anúncio.");
    } finally {
      setOcupado(null);
      setEncerrar(null);
    }
  }

  return <section ref={regiaoAnuncios} className="flex flex-col gap-6" aria-labelledby="titulo-anuncios">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><h2 id="titulo-anuncios" className="text-h2">Meus anúncios</h2><p className="mt-2 max-w-[55ch] text-sm text-tinta-suave">Acompanhe o estado e gerencie seus anúncios.</p></div>
      <Button render={<Link href="/vender/anunciar" />}>Novo anúncio</Button>
    </header>
    {dados?.dadosDemonstracao ? <p role="note" className="rounded-lg border border-border bg-papel-escuro p-3 text-sm">Exemplos do modo de demonstração. Nenhum anúncio foi salvo na API.</p> : null}
    {erro ? <p role="alert" className="rounded-lg border border-border p-4 text-sm">{erro}</p> : null}
    {aviso ? <p role="status" className="rounded-lg border border-border bg-papel-escuro p-3 text-sm">{aviso}</p> : null}
    {!dados && !erro ? <p role="status" className="text-sm text-tinta-suave">Carregando anúncios…</p> : null}
    {dados ? <Tabs value={filtro} onValueChange={(valor) => setFiltro(valor as Filtro)}>
      <TabsList aria-label="Filtrar anúncios" className="w-full justify-start overflow-x-auto sm:w-auto">
        <TabsTrigger value="todos">Todos <span className="ml-1 tabular-nums">{dados.anuncios.length}</span></TabsTrigger>
        <TabsTrigger value="ativos">Ativos</TabsTrigger>
        <TabsTrigger value="encerrados">Encerrados</TabsTrigger>
      </TabsList>
    </Tabs> : null}
    {dados && anuncios.length ? <ul className="divide-y divide-border border-y border-border" aria-label="Anúncios do vendedor">
      {anuncios.map((anuncio) => <li key={anuncio.id} className="grid min-w-0 gap-4 py-4 sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:items-center">
        <Image src={anuncio.imagem} alt="" width={80} height={80} className="size-20 rounded-xl border border-border bg-creme-escuro object-cover" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h3 className="break-words font-semibold">{anuncio.modelo}</h3><Badge variant={anuncio.status === "vendido" || anuncio.status === "encerrado" ? "secondary" : anuncio.status === "reservado" ? "outline" : "default"}>{STATUS[anuncio.status]}</Badge></div>
          <p className="mt-1 text-sm text-tinta-suave">Condição: {anuncio.condicao} · Atualizado em {new Date(`${anuncio.atualizadoEm}T12:00:00`).toLocaleDateString("pt-BR")}</p>
          <p className="mt-1 text-sm">{anuncio.propostas} {anuncio.propostas === 1 ? "proposta" : "propostas"}</p>
          {!anuncio.podeEditar && anuncio.motivoEdicaoIndisponivel ? <p className="mt-2 max-w-[65ch] text-sm text-tinta-suave">{anuncio.motivoEdicaoIndisponivel}</p> : null}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button type="button" variant="outline" size="sm" aria-label={`Ações do anúncio ${anuncio.modelo}`} disabled={ocupado === anuncio.id} />}><MoreHorizontal aria-hidden className="size-4" /> Ações</DropdownMenuTrigger>
          <DropdownMenuContent align="end" portalContainer={regiaoAnuncios} className="min-w-48">
            {anuncio.podeEditar ? <DropdownMenuItem render={<Link href={`/conta/anuncios/${encodeURIComponent(anuncio.id)}`} />}><Pencil aria-hidden />Editar</DropdownMenuItem> : <DropdownMenuItem disabled title={anuncio.motivoEdicaoIndisponivel ?? undefined}><Pencil aria-hidden />Edição indisponível</DropdownMenuItem>}
            {anuncio.podePausar ? <DropdownMenuItem disabled={ocupado === anuncio.id} onClick={() => void mudar(anuncio, { acao: "pausar" }, true)}><Pause aria-hidden />Pausar anúncio</DropdownMenuItem> : null}
            {anuncio.podeRetomar ? <DropdownMenuItem disabled={ocupado === anuncio.id} onClick={() => void mudar(anuncio, { acao: "retomar" })}><Play aria-hidden />Retomar anúncio</DropdownMenuItem> : null}
            {anuncio.podeEncerrar ? <DropdownMenuItem variant="destructive" disabled={ocupado === anuncio.id} onClick={() => setEncerrar(anuncio)}><XCircle aria-hidden />Encerrar anúncio</DropdownMenuItem> : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </li>)}
    </ul> : null}
    {dados && !anuncios.length ? <p className="rounded-xl border border-dashed border-border p-6 text-sm text-tinta-suave">{dados.anuncios.length ? "Não há anúncios neste filtro." : "Você ainda não tem anúncios."}</p> : null}
    <Dialog open={!!encerrar} onOpenChange={(aberto) => { if (!aberto) setEncerrar(null); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Encerrar anúncio?</DialogTitle><DialogDescription>{encerrar ? `“${encerrar.modelo}” deixará de aparecer como anúncio ativo. Esta ação não pode ser desfeita.` : "O anúncio deixará de ficar ativo."}</DialogDescription></DialogHeader>
        <DialogFooter><Button type="button" variant="outline" onClick={() => setEncerrar(null)}>Manter anúncio</Button><Button type="button" variant="destructive" disabled={!encerrar || ocupado === encerrar.id} onClick={() => encerrar && void mudar(encerrar, { acao: "encerrar" })}>Encerrar anúncio</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </section>;
}
