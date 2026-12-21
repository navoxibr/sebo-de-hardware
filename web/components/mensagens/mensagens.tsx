"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, CircleAlert, MessageCircle, RefreshCw, Send, ShieldAlert } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CartaoProposta } from "@/components/proposta/cartao-proposta";
import { FormularioProposta, type ResultadoFormularioProposta } from "@/components/proposta/formulario-proposta";
import {
  carregarMensagens,
  criarProposta,
  enviarMensagem,
  responderProposta,
} from "@/lib/api/mensagens/cliente";
import type {
  CaixaMensagens,
  Conversa,
  EntradaProposta,
  Proposta,
  ResultadoEnvioMensagem,
} from "@/lib/api/mensagens/contrato";
import { formatarPreco } from "@/lib/format";

function hora(valor: string): string {
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? "" : new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(data);
}

function erroHumano(erro: unknown): string {
  return erro instanceof Error ? erro.message : "Não foi possível carregar suas conversas. Tente novamente.";
}

function CompositorMensagem({
  valor,
  aoMudar,
  aoEnviar,
  enviando,
  falha,
  repetir,
}: {
  valor: string;
  aoMudar: (valor: string) => void;
  aoEnviar: (evento: React.FormEvent<HTMLFormElement>) => void;
  enviando: boolean;
  falha: boolean;
  repetir: () => void;
}) {
  return (
    <div className="border-t border-border bg-background p-3 sm:p-4">
      {falha ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/40 bg-creme p-3 text-sm" role="alert">
          <span>Mensagem não enviada. Confira a conexão e tente novamente.</span>
          <Button type="button" size="sm" variant="outline" onClick={repetir}><RefreshCw aria-hidden /> Tentar novamente</Button>
        </div>
      ) : null}
      <form onSubmit={aoEnviar} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="sr-only" htmlFor="texto-mensagem">Mensagem</label>
        <textarea
          id="texto-mensagem"
          name="mensagem"
          rows={2}
          maxLength={1000}
          value={valor}
          onChange={(evento) => aoMudar(evento.target.value)}
          placeholder="Escreva uma mensagem para o vendedor…"
          className="min-h-20 w-full min-w-0 resize-y rounded-md border border-borda-campo bg-background px-3 py-2 text-sm leading-6 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
          aria-describedby="aviso-mensagem tamanho-mensagem"
          disabled={enviando || falha}
        />
        <Button type="submit" className="min-h-11 shrink-0 sm:min-w-28" disabled={enviando || falha || !valor.trim()}>
          {enviando ? "Enviando…" : <><Send aria-hidden /> Enviar</>}
        </Button>
      </form>
      <div className="mt-1 flex justify-between gap-3 text-xs text-tinta-suave">
        <span id="aviso-mensagem">Não envie telefone, e-mail, endereço ou links.</span>
        <span id="tamanho-mensagem" className="tabular-nums">{valor.length}/1000</span>
      </div>
    </div>
  );
}

function MensagemBolha({ texto, propria, criadaEm, estadoLocal }: {
  texto: string;
  propria: boolean;
  criadaEm: string;
  estadoLocal?: "enviando" | "falhou";
}) {
  return (
    <div className={`flex ${propria ? "justify-end" : "justify-start"}`}>
      <article className={`max-w-[88%] rounded-xl px-3 py-2 sm:max-w-[75%] ${propria ? "bg-petroleo text-papel" : "bg-superficie-alt text-tinta"}`}>
        <p className="whitespace-pre-wrap break-words text-sm leading-6">{texto}</p>
        <p className={`mt-1 text-right text-[11px] ${propria ? "text-papel/80" : "text-tinta-suave"}`}>
          {estadoLocal === "enviando" ? "Enviando…" : estadoLocal === "falhou" ? "Falha no envio" : hora(criadaEm)}
        </p>
      </article>
    </div>
  );
}

export function Mensagens({ anuncioId, conversaId, abrirPropostaAoCarregar = false }: { anuncioId?: string; conversaId?: string; abrirPropostaAoCarregar?: boolean }) {
  const [caixa, setCaixa] = useState<CaixaMensagens | null>(null);
  const [selecionadaId, setSelecionadaId] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState<string | null>(null);
  const [texto, setTexto] = useState("");
  const [envioLocal, setEnvioLocal] = useState<{ texto: string; chave: string; estado: "enviando" | "falhou" } | null>(null);
  const [avisoContato, setAvisoContato] = useState<string | null>(null);
  const [dialogo, setDialogo] = useState<"nova" | "contraproposta" | null>(null);
  const [propostaEmEdicao, setPropostaEmEdicao] = useState<Proposta | null>(null);
  const [propostaPendenteId, setPropostaPendenteId] = useState<string | null>(null);
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [listaMobile, setListaMobile] = useState(false);
  const [busca, setBusca] = useState("");
  const rolagemRef = useRef<HTMLDivElement>(null);
  const seguirFimRef = useRef(true);
  const ultimaConversaRef = useRef<string | null>(null);

  async function carregar(selecao: { conversaId?: string; anuncioId?: string } = {}) {
    setCarregando(true);
    setErroCarregar(null);
    try {
      const dados = await carregarMensagens(selecao);
      setCaixa(dados);
      setSelecionadaId(dados.conversaSelecionadaId ?? dados.conversas[0]?.id ?? null);
      if (abrirPropostaAoCarregar && dados.conversas.some((item) => item.id === dados.conversaSelecionadaId && item.papelAtual === "comprador" && item.anuncio.aceitaProposta)) {
        setDialogo("nova");
      }
      seguirFimRef.current = true;
    } catch (erro) {
      setErroCarregar(erroHumano(erro));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    const tarefa = window.setTimeout(() => void carregar({ conversaId, anuncioId }), 0);
    return () => window.clearTimeout(tarefa);
    // Os parâmetros da URL só definem a seleção inicial.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const conversas = caixa?.conversas ?? [];
  const conversasVisiveis = conversas.filter((item) => `${item.interlocutor} ${item.anuncio.titulo}`.toLocaleLowerCase("pt-BR").includes(busca.trim().toLocaleLowerCase("pt-BR")));
  const conversa = conversas.find((item) => item.id === selecionadaId) ?? null;

  useLayoutEffect(() => {
    const area = rolagemRef.current?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]');
    if (!area || !conversa) return;
    const mudouConversa = ultimaConversaRef.current !== conversa.id;
    ultimaConversaRef.current = conversa.id;
    const pertoDoFim = area.scrollHeight - area.scrollTop - area.clientHeight < 90;
    if (mudouConversa || seguirFimRef.current || pertoDoFim) {
      area.scrollTop = area.scrollHeight;
      seguirFimRef.current = false;
    }
  }, [conversa, envioLocal?.estado]);

  function substituirConversa(atualizada: Conversa) {
    setCaixa((anterior) => anterior ? {
      ...anterior,
      conversas: anterior.conversas.map((item) => item.id === atualizada.id ? atualizada : item),
    } : anterior);
  }

  async function enviar(textoEnviar: string, chaveIdempotencia: string) {
    if (!conversa || !textoEnviar.trim()) return;
    setAvisoContato(null);
    setEnvioLocal({ texto: textoEnviar, chave: chaveIdempotencia, estado: "enviando" });
    seguirFimRef.current = true;
    try {
      const resultado: ResultadoEnvioMensagem = await enviarMensagem(conversa.id, textoEnviar, chaveIdempotencia);
      if (resultado.estado === "bloqueada") {
        setAvisoContato(resultado.motivo);
        setEnvioLocal(null);
        return;
      }
      substituirConversa({ ...conversa, mensagens: [...conversa.mensagens, resultado.mensagem] });
      setEnvioLocal(null);
    } catch {
      setEnvioLocal({ texto: textoEnviar, chave: chaveIdempotencia, estado: "falhou" });
    }
  }

  function enviarFormulario(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!texto.trim() || envioLocal) return;
    const copia = texto.trim();
    setTexto("");
    void enviar(copia, crypto.randomUUID());
  }

  async function criar(entrada: EntradaProposta): Promise<ResultadoFormularioProposta> {
    if (!conversa) return { ok: false, mensagem: "Selecione uma conversa para continuar." };
    setErroAcao(null);
    try {
      const resultado = await criarProposta(conversa.id, entrada);
      if (resultado.estado === "abaixo-do-limite") return { ok: false, mensagem: resultado.mensagem };
      await carregar({ conversaId: conversa.id });
      setDialogo(null);
      return { ok: true };
    } catch (erro) {
      return { ok: false, mensagem: erroHumano(erro) };
    }
  }

  async function responder(proposta: Proposta, acao: "aceitar" | "recusar") {
    setPropostaPendenteId(proposta.id);
    setErroAcao(null);
    try {
      await responderProposta(proposta.id, { acao });
      if (conversa) await carregar({ conversaId: conversa.id });
    } catch (erro) {
      setErroAcao(erroHumano(erro));
    } finally {
      setPropostaPendenteId(null);
    }
  }

  async function contrapropor(entrada: EntradaProposta): Promise<ResultadoFormularioProposta> {
    if (!propostaEmEdicao) return { ok: false, mensagem: "Selecione uma proposta para responder." };
    setPropostaPendenteId(propostaEmEdicao.id);
    setErroAcao(null);
    try {
      await responderProposta(propostaEmEdicao.id, { acao: "contrapropor", ...entrada });
      if (conversa) await carregar({ conversaId: conversa.id });
      setDialogo(null);
      setPropostaEmEdicao(null);
      return { ok: true };
    } catch (erro) {
      return { ok: false, mensagem: erroHumano(erro) };
    } finally {
      setPropostaPendenteId(null);
    }
  }

  function abrirContraproposta(proposta: Proposta) {
    setPropostaEmEdicao(proposta);
    setDialogo("contraproposta");
  }

  const classeLista = `min-w-0 flex-col border border-border bg-background lg:flex ${listaMobile ? "flex" : "hidden"}`;
  const classeConversa = `min-w-0 flex-col overflow-hidden border border-border bg-background lg:flex ${listaMobile ? "hidden" : "flex"}`;

  return (
    <section aria-labelledby="mensagens-titulo" className="min-w-0">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="mensagens-titulo" className="text-h2">Mensagens</h2>
          <p className="mt-1 text-sm text-tinta-suave">Converse sobre a peça e negocie pelo Sebo.</p>
        </div>
        {caixa?.demonstracao ? <Badge variant="outline">Demonstração</Badge> : null}
      </div>

      {carregando ? <div className="flex min-h-[55rem] items-start rounded-md border border-border p-4 text-sm md:min-h-[47rem]" role="status">Carregando conversas…</div> : null}
      {erroCarregar ? (
        <div className="rounded-md border border-destructive/40 bg-creme p-4" role="alert">
          <p className="text-sm">{erroCarregar}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={() => void carregar({ conversaId, anuncioId })}>Tentar novamente</Button>
        </div>
      ) : null}

      {!carregando && caixa && conversas.length === 0 ? (
        <div className="rounded-md border border-border p-8 text-center">
          <MessageCircle aria-hidden className="mx-auto size-6 text-petroleo" />
          <h3 className="mt-3 font-semibold">Nenhuma conversa ainda</h3>
          <p className="mt-1 text-sm text-tinta-suave">Abra uma conversa pelo anúncio para falar com o vendedor.</p>
        </div>
      ) : null}

      {!carregando && conversa ? (
        <div className="grid min-h-[55rem] gap-3 md:min-h-[47rem] lg:grid-cols-[minmax(12rem,0.72fr)_minmax(0,1.7fr)]">
          <aside aria-label="Conversas" className={classeLista}>
            <div className="border-b border-border p-3">
              <label htmlFor="buscar-conversas" className="sr-only">Buscar conversas</label>
              <input id="buscar-conversas" type="search" value={busca} onChange={(evento) => setBusca(evento.target.value)} placeholder="Buscar conversas" className="h-10 w-full rounded-md border border-borda-campo bg-background px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none" />
            </div>
            <ul className="flex-1 divide-y divide-border overflow-y-auto">
              {conversasVisiveis.map((item) => {
                const ultima = item.mensagens.at(-1);
                const ativa = item.id === conversa.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={ativa ? "true" : undefined}
                      onClick={() => { setSelecionadaId(item.id); setListaMobile(false); setAvisoContato(null); seguirFimRef.current = true; }}
                      className={`min-h-20 w-full px-3 py-3 text-left hover:bg-superficie-alt focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${ativa ? "bg-superficie-alt" : "bg-background"}`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold">{item.interlocutor}</span>
                        {item.propostas.some((proposta) => proposta.status === "pendente" || proposta.status === "contraproposta") ? <span className="size-2 shrink-0 rounded-full bg-petroleo" aria-label="Proposta ativa" /> : null}
                      </span>
                      <span className="mt-1 block truncate text-xs text-tinta-suave">{item.anuncio.titulo}</span>
                      <span className="mt-1 block truncate text-xs text-tinta-suave">{ultima?.texto ?? "Conversa sobre o anúncio"}</span>
                    </button>
                  </li>
                );
              })}
              {conversasVisiveis.length === 0 ? <li className="p-4 text-sm text-tinta-suave">Nenhuma conversa encontrada.</li> : null}
            </ul>
          </aside>

          <section aria-label={`Conversa com ${conversa.interlocutor}`} className={classeConversa}>
            <header className="flex min-h-14 items-center gap-2 border-b border-border px-3 py-2 sm:px-4">
              <Button className="lg:hidden" variant="ghost" size="icon-sm" aria-label="Voltar à lista de conversas" onClick={() => setListaMobile(true)}><ArrowLeft aria-hidden /></Button>
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold">{conversa.interlocutor}</h3>
                <p className="text-xs text-tinta-suave">{conversa.papelAtual === "comprador" ? "Você está como comprador" : "Você está como vendedor"}</p>
              </div>
            </header>

            <div className="border-b border-border p-3 sm:p-4">
              <div className="grid gap-3 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:items-center">
                {conversa.anuncio.imagem ? <Image src={conversa.anuncio.imagem} alt={conversa.anuncio.titulo} width={96} height={96} className="size-16 rounded-md border border-border object-cover sm:size-[4.5rem]" /> : <div aria-hidden="true" className="size-16 rounded-md bg-superficie-alt sm:size-[4.5rem]" />}
                <div className="min-w-0">
                  <p className="text-xs text-tinta-suave">Anúncio fixado</p>
                  <h4 className="break-words font-semibold">{conversa.anuncio.titulo}</h4>
                  <p className="mt-1 text-sm text-tinta-suave">Condição: {conversa.anuncio.condicao.replaceAll("-", " ")} · {formatarPreco(conversa.anuncio.precoPix)} no Pix</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Link href={`/p/${encodeURIComponent(conversa.anuncio.slug)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Ver anúncio</Link>
                    {conversa.papelAtual === "comprador" && conversa.anuncio.aceitaProposta ? <Button size="sm" onClick={() => { setPropostaEmEdicao(null); setDialogo("nova"); }}>Fazer proposta</Button> : null}
                  </div>
                </div>
              </div>
            </div>

            <p id="aviso-pagamento" className="mx-3 mt-3 flex items-start gap-2 rounded-md bg-superficie-alt px-3 py-2 text-xs text-tinta-suave sm:mx-4">
              <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-petroleo" />
              Pagamentos fora do Sebo não têm proteção.
            </p>
            {caixa?.demonstracao ? <p className="mx-3 mt-2 text-xs text-tinta-suave sm:mx-4">Mensagens e propostas desta visualização são exemplos locais e não foram enviadas a um vendedor real.</p> : null}

            {avisoContato ? (
              <div className="mx-3 mt-3 flex gap-2 rounded-md border border-destructive/40 bg-creme p-3 text-sm sm:mx-4" role="alert">
                <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
                <p>{avisoContato}</p>
              </div>
            ) : null}
            {erroAcao ? <p className="mx-3 mt-3 text-sm text-destructive sm:mx-4" role="alert">{erroAcao}</p> : null}

            <div ref={rolagemRef} className="min-h-52 min-w-0 flex-1 overflow-hidden">
              <ScrollArea className="h-full min-h-52 max-h-[min(52dvh,34rem)]">
                <div role="log" aria-label="Mensagens da conversa" aria-live="polite" aria-relevant="additions" className="flex flex-col gap-3 p-3 sm:p-4">
                  {conversa.mensagens.map((item) => <MensagemBolha key={item.id} texto={item.texto} propria={item.autor === conversa.papelAtual} criadaEm={item.criadaEm} />)}
                  {envioLocal ? <MensagemBolha texto={envioLocal.texto} propria criadaEm={new Date().toISOString()} estadoLocal={envioLocal.estado} /> : null}
                  {conversa.propostas.map((proposta) => (
                    <div key={proposta.id} className="flex justify-center py-1">
                      <CartaoProposta
                        proposta={proposta}
                        papel={conversa.papelAtual}
                        acoes={{
                          aceitar: (item) => void responder(item, "aceitar"),
                          recusar: (item) => void responder(item, "recusar"),
                          contrapropor: abrirContraproposta,
                          pendente: propostaPendenteId === proposta.id,
                        }}
                      />
                    </div>
                  ))}
                  {!conversa.mensagens.length && !conversa.propostas.length ? <p className="py-8 text-center text-sm text-tinta-suave">Comece a conversa com uma pergunta sobre o anúncio.</p> : null}
                </div>
              </ScrollArea>
            </div>

            <CompositorMensagem
              valor={texto}
              aoMudar={(valor) => { setTexto(valor); setAvisoContato(null); }}
              aoEnviar={enviarFormulario}
              enviando={envioLocal?.estado === "enviando"}
              falha={envioLocal?.estado === "falhou"}
              repetir={() => { if (envioLocal) void enviar(envioLocal.texto, envioLocal.chave); }}
            />
          </section>
        </div>
      ) : null}

      <FormularioProposta
        key={`${dialogo ?? "fechado"}-${propostaEmEdicao?.id ?? "nova"}`}
        aberto={dialogo !== null}
        aoMudar={(aberto) => { if (!aberto) { setDialogo(null); setPropostaEmEdicao(null); } }}
        titulo={dialogo === "contraproposta" ? "Enviar contraproposta" : "Fazer uma proposta"}
        descricao={dialogo === "contraproposta" ? "Informe outro valor e por quanto tempo ele vale." : "Escolha um valor e um prazo para o vendedor responder."}
        valorInicialCentavos={dialogo === "contraproposta" ? propostaEmEdicao?.valorCentavos : undefined}
        enviar={dialogo === "contraproposta" ? contrapropor : criar}
      />
    </section>
  );
}
