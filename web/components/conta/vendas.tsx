"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, ChevronRight, Printer, Upload } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusDisputa } from "@/components/pedido/status-disputa";
import { useConta } from "@/lib/conta-cliente";
import { formatarData, formatarPreco } from "@/lib/format";
import type { EstadoCustodia, EstadoVenda, ResumoVenda, VendaDetalhe } from "@/lib/api/vendas/contrato";
import { cn } from "@/lib/utils";

const ROTULOS: Record<EstadoVenda, string> = {
  aguardando_pagamento: "Aguardando pagamento",
  pago: "Pagamento aprovado",
  enviado: "Em trânsito",
  entregue: "Entregue",
  em_disputa: "Em disputa",
  concluido: "Concluída",
  cancelado: "Cancelada",
};

const ROTULOS_CUSTODIA: Record<EstadoCustodia, string> = {
  pendente: "Pagamento pendente",
  retido: "Valor protegido",
  liberado: "Valor liberado",
  reembolsado: "Valor devolvido ao comprador",
};

function Prazo({ valor, vencido = false }: { valor: string; vencido?: boolean }) {
  const data = new Date(valor);
  const texto = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo",
  }).format(data);
  return <>{vencido ? "Prazo venceu em " : "até "}{texto}</>;
}

function Estado({ estado, rotulo }: { estado: EstadoVenda; rotulo?: string }) {
  const cor = estado === "concluido" ? "bg-sucesso-fundo text-sucesso" : estado === "em_disputa" || estado === "cancelado" ? "bg-aviso-fundo text-aviso" : "border border-border bg-creme-escuro text-foreground";
  return <span className={cn("inline-flex min-h-6 items-center rounded-full px-2.5 text-xs font-semibold", cor)}>{rotulo ?? (estado === "pago" ? "Preparar envio" : ROTULOS[estado])}</span>;
}

export function MinhasVendas() {
  const [vendas, setVendas] = useState<ResumoVenda[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const modoVendedor = useConta((s) => s.usuario?.modoVendedor === true);

  useEffect(() => {
    let ativa = true;
    void fetch("/api/conta/vendas", { cache: "no-store" }).then(async (resposta) => {
      const dados = await resposta.json() as { vendas?: ResumoVenda[]; erro?: string };
      if (!resposta.ok) throw new Error(dados.erro ?? "Não foi possível carregar suas vendas.");
      if (ativa) setVendas(dados.vendas ?? []);
    }).catch((falha: unknown) => ativa && setErro(falha instanceof Error ? falha.message : "Não foi possível carregar suas vendas."));
    return () => { ativa = false; };
  }, []);

  if (erro && !modoVendedor) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-6 sm:p-8">
        <h3 className="text-lg font-semibold">Ative o modo vendedor para ver suas vendas</h3>
        <p className="max-w-prose text-sm text-tinta-suave">O modo vendedor usa a mesma conta. A publicação e os saques dependem da aprovação da sua identidade.</p>
        <Link href="/conta/dados" className={buttonVariants()}>Quero vender</Link>
      </div>
    );
  }
  if (erro) return <div className="flex flex-col items-start gap-3"><p role="alert">{erro}</p><Button variant="outline" onClick={() => window.location.reload()}>Tentar novamente</Button></div>;
  if (!vendas) return <p role="status">Carregando vendas…</p>;
  if (vendas.length === 0) {
    return <div className="rounded-bloco border border-border bg-papel p-6 sm:p-8"><h3 className="text-lg font-semibold">Você ainda não tem vendas.</h3><p className="mt-2 text-sm text-tinta-suave">Quando uma peça sua for comprada, o próximo passo aparece aqui.</p></div>;
  }

  return (
    <ul aria-label="Vendas por próximo prazo" className="flex flex-col gap-3">
      {vendas.map((venda) => {
        const vencido = venda.prazoPostagemAtrasada === true;
        return (
          <li key={venda.id}>
            <Link href={`/conta/vendas/${encodeURIComponent(venda.id)}`} className="group flex min-w-0 flex-col gap-4 rounded-bloco border border-border bg-papel p-4 transition-colors duration-(--dur-rapida) hover:bg-creme-escuro focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo sm:flex-row sm:items-center sm:p-5">
              <Image src={venda.item.imagem} alt="" width={72} height={72} loading="lazy" className="size-18 shrink-0 rounded-xl border border-border bg-creme-escuro object-cover" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">Venda #{venda.id.replace("venda-", "")}</span><Estado estado={venda.estado} rotulo={vencido ? "Prazo vencido" : undefined} /></div>
                <p className="mt-1 truncate text-sm">{venda.item.nome}</p>
                <p className="mt-1 text-sm text-tinta-suave">{venda.proximaAcao}</p>
                {venda.prazoPostagemAte ? <p className={cn("mt-1 text-sm font-semibold", vencido ? "text-destrutivo" : "text-petroleo")}><Prazo valor={venda.prazoPostagemAte} vencido={vencido} /></p> : null}
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                <span className="font-display text-lg font-extrabold tabular-nums">{formatarPreco(venda.valor)}</span>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-cobre-texto">Ver venda <ChevronRight aria-hidden className="size-4" /></span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function TextoCustodia({ estado, valor }: { estado: EstadoCustodia; valor: number }) {
  const explicacoes: Record<EstadoCustodia, string> = {
    pendente: "Ainda não há pagamento confirmado. O endereço do comprador permanece oculto.",
    retido: "O pagamento está protegido. Ele será liberado depois da entrega e do fim do prazo de contestação.",
    liberado: "A venda foi concluída e o valor foi liberado para o vendedor.",
    reembolsado: "Esta venda foi cancelada e o pagamento voltou ao comprador.",
  };
  return (
    <section aria-labelledby="custodia-venda" className="rounded-bloco border border-border bg-papel p-4 sm:p-5">
      <h3 id="custodia-venda" className="font-semibold">Custódia do pagamento</h3>
      <p className="mt-2 flex flex-wrap items-center justify-between gap-2"><span>{ROTULOS_CUSTODIA[estado]}</span><strong className="font-display text-xl tabular-nums">{formatarPreco(valor)}</strong></p>
      <p className="mt-2 max-w-prose text-sm text-tinta-suave">{explicacoes[estado]}</p>
    </section>
  );
}

function LinhaDoTempoVenda({ venda }: { venda: VendaDetalhe }) {
  return (
    <section aria-labelledby="historico-venda">
      <h3 id="historico-venda" className="text-lg font-semibold">Etapas da venda</h3>
      <ol className="mt-3 flex flex-col gap-0">
        {venda.historico.map((evento, indice) => (
          <li key={`${evento.estado}-${evento.ocorridoEm}`} className="relative flex gap-3 pb-5 last:pb-0">
            {indice < venda.historico.length - 1 ? <span aria-hidden className="absolute left-[0.4375rem] top-3 h-full w-px bg-border" /> : null}
            <span aria-hidden className="relative z-10 mt-1 flex size-4 shrink-0 items-center justify-center rounded-full bg-petroleo text-papel"><Check className="size-2.5" /></span>
            <div className="min-w-0">
              <p className="font-semibold">{ROTULOS[evento.estado]}</p>
              <p className="text-sm text-tinta-suave">{evento.descricao}</p>
              <time className="mt-1 block text-xs text-tinta-suave" dateTime={evento.ocorridoEm}>{formatarData(evento.ocorridoEm)}</time>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function DetalheVenda({ id }: { id: string }) {
  const modoVendedor = useConta((s) => s.usuario?.modoVendedor === true);
  const [venda, setVenda] = useState<VendaDetalhe | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviandoFotos, setEnviandoFotos] = useState(false);
  const [marcandoPostada, setMarcandoPostada] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  const [rastreio, setRastreio] = useState("");

  useEffect(() => {
    let ativa = true;
    void fetch(`/api/conta/vendas/${encodeURIComponent(id)}`, { cache: "no-store" }).then(async (resposta) => {
      const dados = await resposta.json() as VendaDetalhe & { erro?: string };
      if (!resposta.ok) throw new Error(dados.erro ?? "Não encontramos esta venda.");
      if (ativa) setVenda(dados);
    }).catch((falhaVenda: unknown) => ativa && setErro(falhaVenda instanceof Error ? falhaVenda.message : "Não encontramos esta venda."));
    return () => { ativa = false; };
  }, [id]);

  async function enviarFotos(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    setFalha(null);
    setMensagem(null);
    setEnviandoFotos(true);
    const corpo = new FormData();
    Array.from(arquivos).forEach((arquivo) => corpo.append("fotos", arquivo));
    try {
      const resposta = await fetch(`/api/conta/vendas/${encodeURIComponent(id)}/fotos`, { method: "POST", body: corpo, cache: "no-store" });
      const dados = await resposta.json() as VendaDetalhe & { erro?: string };
      if (!resposta.ok) throw new Error(dados.erro ?? "Não foi possível receber as fotos.");
      setVenda(dados);
      setMensagem("Fotos da embalagem recebidas.");
    } catch (erroUpload) {
      setFalha(erroUpload instanceof Error ? erroUpload.message : "Não foi possível receber as fotos.");
    } finally {
      setEnviandoFotos(false);
    }
  }

  async function marcarPostada() {
    setFalha(null);
    setMensagem(null);
    setMarcandoPostada(true);
    try {
      const resposta = await fetch(`/api/conta/vendas/${encodeURIComponent(id)}`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ acao: "postar", rastreio: rastreio.trim() || undefined }),
      });
      const dados = await resposta.json() as VendaDetalhe & { erro?: string };
      if (!resposta.ok) throw new Error(dados.erro ?? "Não foi possível atualizar a venda.");
      setVenda(dados);
      setMensagem("Venda marcada como postada.");
    } catch (erroPostagem) {
      setFalha(erroPostagem instanceof Error ? erroPostagem.message : "Não foi possível atualizar a venda.");
    } finally {
      setMarcandoPostada(false);
    }
  }

  if (erro && !modoVendedor) return <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-6"><h2 className="text-lg font-semibold">Ative o modo vendedor para ver esta página</h2><p>{erro}</p><Link className={buttonVariants()} href="/conta/dados">Quero vender</Link></div>;
  if (erro) return <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-6"><h2 className="text-h2">Não encontramos esta venda.</h2><p>{erro}</p><Link className={buttonVariants()} href="/conta/vendas">Voltar para minhas vendas</Link></div>;
  if (!venda) return <p role="status">Carregando venda…</p>;
  const postar = venda.estado === "pago" && venda.podeMarcarPostada;
  const prazoVencido = venda.estado === "pago" && !venda.podeMarcarPostada;

  return (
    <div className="flex flex-col gap-7">
      <header>
        <Link href="/conta/vendas" className="inline-flex items-center gap-1 text-sm font-semibold text-cobre-texto underline underline-offset-4"><ArrowLeft aria-hidden className="size-4" /> Minhas vendas</Link>
        <h2 className="mt-3 flex flex-wrap items-center gap-3 text-h2">Venda #{venda.id.replace("venda-", "")} <Estado estado={venda.estado} rotulo={prazoVencido ? "Prazo vencido" : undefined} /></h2>
        <p className="mt-1 text-sm text-tinta-suave">Recebida em {formatarData(venda.criadaEm)}</p>
      </header>

      <section aria-labelledby="item-venda" className="flex items-center gap-4 rounded-bloco border border-border bg-papel p-4">
        <Image src={venda.item.imagem} alt="" width={84} height={84} loading="lazy" className="size-20 shrink-0 rounded-xl border border-border bg-creme-escuro object-cover" />
        <div className="min-w-0"><h3 id="item-venda" className="font-semibold">{venda.item.nome}</h3><p className="mt-1 text-sm text-tinta-suave">Valor da venda</p><p className="font-display text-xl font-extrabold tabular-nums">{formatarPreco(venda.valor)}</p></div>
      </section>

      <TextoCustodia estado={venda.estadoCustodia} valor={venda.valor} />
      <LinhaDoTempoVenda venda={venda} />

      {venda.estado === "pago" ? (
        <section aria-labelledby="preparar-venda" className="flex flex-col gap-4 rounded-bloco border border-border bg-papel p-4 sm:p-5">
          <div>
            <h3 id="preparar-venda" className="text-lg font-semibold">Preparar o envio</h3>
            {venda.prazoPostagemAte ? <p className={cn("mt-1 text-sm font-semibold", prazoVencido ? "text-destrutivo" : "text-petroleo")}><Prazo valor={venda.prazoPostagemAte} vencido={prazoVencido} /></p> : null}
            {venda.explicacao ? <p className="mt-2 text-sm text-destrutivo">{venda.explicacao}</p> : <p className="mt-2 max-w-prose text-sm text-tinta-suave">Fotografe a caixa fechada e cada lado da embalagem. São necessárias três fotos para registrar o estado antes do transporte.</p>}
          </div>
          {postar ? (
            <>
              <label htmlFor="fotos-embalagem" className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold transition-colors duration-(--dur-rapida) hover:bg-creme-escuro focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-petroleo">
                <Upload aria-hidden className="size-4" /> {enviandoFotos ? "Enviando fotos…" : "Enviar fotos da embalagem"}
              </label>
              <input id="fotos-embalagem" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={enviandoFotos || venda.fotosEmbalagem.length === 3} onChange={(evento) => { void enviarFotos(evento.currentTarget.files); evento.currentTarget.value = ""; }} className="sr-only" aria-describedby="fotos-ajuda" />
              <p id="fotos-ajuda" className="text-sm text-tinta-suave">JPEG, PNG ou WebP · até 10 MB por foto · {venda.fotosEmbalagem.length} de 3 recebidas.</p>
              {venda.fotosEmbalagem.length ? <ul aria-label="Fotos da embalagem recebidas" className="flex flex-col gap-1 text-sm">{venda.fotosEmbalagem.map((foto) => <li key={foto.id}>{foto.nome}</li>)}</ul> : null}
              <label htmlFor="rastreio-venda" className="flex max-w-sm flex-col gap-1 text-sm font-semibold">Código de rastreio <span className="font-normal text-tinta-suave">Opcional. Você pode adicionar depois.</span></label>
              <Input id="rastreio-venda" name="rastreio" autoComplete="off" spellCheck={false} value={rastreio} onChange={(evento) => setRastreio(evento.target.value)} maxLength={80} placeholder="Ex.: BR123456789…" />
              <Button type="button" className="w-fit" disabled={marcandoPostada || enviandoFotos || venda.fotosEmbalagem.length !== 3} onClick={() => void marcarPostada()}>{marcandoPostada ? "Salvando…" : "Marcar como postado"}</Button>
            </>
          ) : prazoVencido ? (
            <p role="status" className="rounded-xl border border-destrutivo/30 bg-papel p-3 text-sm">A postagem está bloqueada porque o prazo encerrou. Entre em contato com o suporte para entender os próximos passos.</p>
          ) : null}
        </section>
      ) : null}

      {venda.estado === "aguardando_pagamento" ? <p className="rounded-xl border border-border bg-papel p-4 text-sm">O pagamento ainda não foi confirmado. O endereço do comprador e as ações de envio só aparecem depois da aprovação.</p> : null}

      {venda.estado === "entregue" && venda.prazoRecebimentoAte ? <p className="rounded-xl border border-border bg-papel p-4 text-sm">O comprador pode confirmar o recebimento ou abrir uma disputa dentro do prazo de 7 dias. A custódia só termina depois desse prazo.</p> : null}
      {venda.estado === "em_disputa" ? (
        venda.disputa ? (
          <StatusDisputa disputa={venda.disputa} repasse={venda.repasse} vendedor demonstracao={venda.demonstracao} />
        ) : (
          <p role="status" className="max-w-2xl rounded-xl border border-border bg-papel p-4 text-sm">O repasse está bloqueado enquanto a disputa é analisada. Acompanhe as atualizações pelo e-mail do ticket de suporte.</p>
        )
      ) : null}
      {venda.estado === "cancelado" && venda.explicacao ? <p className="rounded-xl border border-border bg-papel p-4 text-sm">{venda.explicacao}</p> : null}
      {venda.motivoCancelamento ? <p className="rounded-xl border border-border bg-papel p-4 text-sm"><strong>Motivo do cancelamento:</strong> {venda.motivoCancelamento} Não envie este pacote.</p> : null}

      {venda.enderecoComprador ? (
        <>
          <section aria-labelledby="endereco-comprador" className="max-w-xl rounded-bloco border border-border bg-papel p-4 sm:p-5">
            <h3 id="endereco-comprador" className="font-semibold">Endereço de entrega</h3>
            <address className="mt-2 text-sm not-italic">{venda.enderecoComprador.nome}<br />{venda.enderecoComprador.rua}, {venda.enderecoComprador.numero}{venda.enderecoComprador.complemento ? ` · ${venda.enderecoComprador.complemento}` : ""}<br />{venda.enderecoComprador.bairro} · {venda.enderecoComprador.cidade}/{venda.enderecoComprador.uf}<br />CEP {venda.enderecoComprador.cep}</address>
          </section>
          <div className="print:hidden flex flex-col items-start gap-1"><Button variant="outline" onClick={() => window.print()}><Printer aria-hidden className="size-4" /> Imprimir etiqueta de endereço</Button><p className="text-xs text-tinta-suave">A etiqueta organiza o endereço para impressão; não substitui a etiqueta da transportadora.</p></div>
          <section id="etiqueta-envio" aria-label="Etiqueta de envio para imprimir" className="hidden border-2 border-black bg-white p-6 text-black">
            <p className="text-sm font-bold uppercase tracking-wide">Etiqueta de envio · venda #{venda.id.replace("venda-", "")}</p>
            <h3 className="mt-5 text-2xl font-bold">{venda.enderecoComprador.nome}</h3>
            <p className="mt-3 text-xl">{venda.enderecoComprador.rua}, {venda.enderecoComprador.numero}</p>
            {venda.enderecoComprador.complemento ? <p className="text-lg">{venda.enderecoComprador.complemento}</p> : null}
            <p className="text-lg">{venda.enderecoComprador.bairro}</p>
            <p className="text-lg">{venda.enderecoComprador.cidade}/{venda.enderecoComprador.uf} · CEP {venda.enderecoComprador.cep}</p>
          </section>
        </>
      ) : null}

      {mensagem ? <p role="status" className="text-sm text-sucesso">{mensagem}</p> : null}
      {falha ? <p role="alert" className="text-sm text-destrutivo">{falha}</p> : null}
    </div>
  );
}
