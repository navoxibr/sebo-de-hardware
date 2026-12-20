"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import type { Pedido } from "@/lib/api/checkout/contrato";
import { formatarData, formatarPreco } from "@/lib/format";
import {
  LIMITES_DISPUTA,
  MOTIVOS_DISPUTA,
  podeAbrirDisputa,
  estadoPedidoRotulo,
  validarAnexoDisputa,
  validarEvidenciasPorMotivo,
  type AnexoDisputa,
  type MotivoDisputa,
} from "@/lib/pedido";

interface ArquivoEnviado extends AnexoDisputa {
  chaveLocal: string;
  arquivo: File;
  progresso: number;
  estado: "enviando" | "enviado" | "erro";
  erro?: string;
}

function orientacaoEvidencia(motivo: MotivoDisputa | "") {
  if (motivo === "item_diferente") return "Envie um único vídeo MP4 contínuo, sem cortes, mostrando a abertura da embalagem. Fotos adicionais são opcionais.";
  if (motivo === "defeito_nao_declarado") return "Envie ao menos uma foto ou um vídeo que mostre o defeito não informado no anúncio.";
  if (motivo === "item_faltando") return "Envie duas fotos: uma da embalagem e outra do conteúdo que chegou.";
  if (motivo === "avaria_no_transporte") return "Envie duas fotos: uma da embalagem e outra do item avariado.";
  if (motivo === "nao_recebido") return "Não é preciso anexar arquivo. A equipe verifica as informações de entrega e o rastreio.";
  return "Escolha um motivo para ver quais evidências enviar.";
}

function mensagemErro(dados: unknown, fallback: string): string {
  if (typeof dados === "object" && dados !== null && "erro" in dados && typeof dados.erro === "string") return dados.erro;
  return fallback;
}

export function AbrirDisputaForm({ id }: { id: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const xhrs = useRef(new Map<string, XMLHttpRequest>());
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [motivo, setMotivo] = useState<MotivoDisputa | "">("");
  const [descricao, setDescricao] = useState("");
  const [arquivos, setArquivos] = useState<ArquivoEnviado[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [enviandoDisputa, setEnviandoDisputa] = useState(false);
  const [etapa, setEtapa] = useState<"dados" | "revisao">("dados");
  const [avisosConfirmados, setAvisosConfirmados] = useState(false);

  useEffect(() => {
    let ativo = true;
    const requisicoesAtivas = xhrs.current;
    void fetch(`/api/conta/pedidos/${encodeURIComponent(id)}`, { cache: "no-store" })
      .then(async (resposta) => {
        const dados = await resposta.json() as Pedido & { erro?: string };
        if (!resposta.ok) throw new Error(dados.erro ?? "Não encontramos esse pedido na sua conta.");
        if (ativo) setPedido(dados);
      })
      .catch((falha: unknown) => ativo && setErro(falha instanceof Error ? falha.message : "Não encontramos esse pedido na sua conta."))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
      for (const xhr of requisicoesAtivas.values()) xhr.abort();
    };
  }, [id]);

  function enviarArquivo(arquivo: File, chaveLocal: string) {
    setArquivos((atuais) => atuais.map((item) => item.chaveLocal === chaveLocal ? { ...item, estado: "enviando", erro: undefined, progresso: 0 } : item));
    const xhr = new XMLHttpRequest();
    xhrs.current.set(chaveLocal, xhr);
    const form = new FormData();
    form.set("arquivo", arquivo);
    xhr.open("POST", `/api/conta/pedidos/${encodeURIComponent(id)}/disputa/anexos`);
    xhr.upload.onprogress = (evento) => {
      if (!evento.lengthComputable) return;
      setArquivos((atuais) => atuais.map((item) => item.chaveLocal === chaveLocal ? { ...item, progresso: Math.round((evento.loaded / evento.total) * 100) } : item));
    };
    xhr.onload = () => {
      xhrs.current.delete(chaveLocal);
      let dados: { anexo?: AnexoDisputa; erro?: string } = {};
      try { dados = JSON.parse(xhr.responseText) as typeof dados; } catch { /* resposta inválida tratada abaixo */ }
      if (xhr.status < 200 || xhr.status >= 300 || !dados.anexo) {
        const mensagem = mensagemErro(dados, "Não foi possível enviar o arquivo. Tente novamente.");
        setArquivos((atuais) => atuais.map((item) => item.chaveLocal === chaveLocal ? { ...item, estado: "erro", erro: mensagem } : item));
        return;
      }
      setArquivos((atuais) => atuais.map((item) => item.chaveLocal === chaveLocal ? { ...item, ...dados.anexo, estado: "enviado", progresso: 100 } : item));
    };
    xhr.onerror = () => {
      xhrs.current.delete(chaveLocal);
      setArquivos((atuais) => atuais.map((item) => item.chaveLocal === chaveLocal ? { ...item, estado: "erro", erro: "O envio foi interrompido. Tente enviar o arquivo novamente." } : item));
    };
    xhr.onabort = () => xhrs.current.delete(chaveLocal);
    xhr.send(form);
  }

  function selecionarArquivos(evento: ChangeEvent<HTMLInputElement>) {
    const novos = Array.from(evento.currentTarget.files ?? []);
    evento.currentTarget.value = "";
    setErro(null);
    if (arquivos.length + novos.length > LIMITES_DISPUTA.maxArquivos) {
      setErro("A disputa aceita até 5 arquivos.");
      return;
    }
    for (const arquivo of novos) {
      const erroArquivo = validarAnexoDisputa(arquivo);
      if (erroArquivo) {
        setErro(erroArquivo);
        continue;
      }
      const chaveLocal = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const item: ArquivoEnviado = {
        id: chaveLocal,
        chaveLocal,
        arquivo,
        nome: arquivo.name,
        tipo: arquivo.type,
        tamanho: arquivo.size,
        progresso: 0,
        estado: "enviando",
      };
      setArquivos((atuais) => [...atuais, item]);
      enviarArquivo(arquivo, chaveLocal);
    }
  }

  async function removerArquivo(item: ArquivoEnviado) {
    xhrs.current.get(item.chaveLocal)?.abort();
    if (item.estado === "enviado") {
      try {
        const resposta = await fetch(`/api/conta/pedidos/${encodeURIComponent(id)}/disputa/anexos`, {
          method: "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ anexoId: item.id }),
        });
        if (!resposta.ok) {
          const dados = await resposta.json().catch(() => ({})) as unknown;
          setErro(mensagemErro(dados, "Não foi possível remover o arquivo. Tente novamente."));
          return;
        }
      } catch {
        setErro("Não foi possível remover o arquivo. Tente novamente.");
        return;
      }
    }
    setArquivos((atuais) => atuais.filter((arquivo) => arquivo.chaveLocal !== item.chaveLocal));
  }

  async function submeter(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    if (!pedido || !motivo) {
      setErro("Escolha um motivo para continuar.");
      return;
    }
    if (descricao.trim().length < 10) {
      setErro("Descreva o problema em pelo menos 10 caracteres.");
      return;
    }
    if (arquivos.some((arquivo) => arquivo.estado !== "enviado")) {
      setErro("Aguarde o envio dos arquivos ou remova os que falharam.");
      return;
    }
    const erroEvidencia = validarEvidenciasPorMotivo(motivo, arquivos);
    if (erroEvidencia) {
      setErro(erroEvidencia);
      setEtapa("dados");
      return;
    }
    if (!avisosConfirmados) {
      setErro("Leia e confirme os avisos antes de abrir a disputa.");
      return;
    }
    setEnviandoDisputa(true);
    try {
      const resposta = await fetch(`/api/conta/pedidos/${encodeURIComponent(id)}/disputa`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          motivo,
          descricao: descricao.trim(),
          anexos: arquivos.map(({ id, tipo }) => ({ id, tipo })),
          avisosConfirmados: true,
        }),
      });
      const dados = await resposta.json() as { pedido?: Pedido; erro?: string };
      if (!resposta.ok || !dados.pedido) throw new Error(dados.erro ?? "Não foi possível abrir a disputa agora.");
      router.push(`/conta/pedidos/${encodeURIComponent(id)}`);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível abrir a disputa agora.");
    } finally {
      setEnviandoDisputa(false);
    }
  }

  function revisarDisputa() {
    setErro(null);
    if (!pedido || !motivo) {
      setErro("Escolha um motivo para continuar.");
      return;
    }
    if (descricao.trim().length < 10) {
      setErro("Descreva o problema em pelo menos 10 caracteres.");
      return;
    }
    if (arquivos.some((arquivo) => arquivo.estado !== "enviado")) {
      setErro("Aguarde o envio dos arquivos ou remova os que falharam.");
      return;
    }
    const erroEvidencia = validarEvidenciasPorMotivo(motivo, arquivos);
    if (erroEvidencia) {
      setErro(erroEvidencia);
      return;
    }
    setAvisosConfirmados(false);
    setEtapa("revisao");
  }

  if (carregando) return <p role="status">Carregando pedido…</p>;
  if (!pedido) return <div className="flex flex-col items-start gap-4"><p role="alert">{erro ?? "Não encontramos esse pedido na sua conta."}</p><Link className={buttonVariants({ variant: "outline" })} href="/conta/pedidos">Ver meus pedidos</Link></div>;

  const elegivel = podeAbrirDisputa(pedido);
  if (!elegivel) {
    return (
      <div className="flex max-w-xl flex-col items-start gap-4">
        <p>Este pedido não pode receber uma disputa agora. A contestação fica disponível para pedidos entregues até o fim do prazo informado pela loja.</p>
        <Link className={buttonVariants({ variant: "outline" })} href={`/conta/pedidos/${encodeURIComponent(id)}`}>Voltar ao pedido</Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <Link href={`/conta/pedidos/${encodeURIComponent(id)}`} className="text-sm font-semibold text-cobre-texto underline underline-offset-4">Voltar ao pedido #{pedido.id}</Link>
      <h2 className="mt-3 text-h2">Abrir disputa</h2>
      <p className="mt-1 text-sm text-tinta-suave">O acompanhamento continua pelo e-mail do ticket de suporte.</p>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-papel p-4">
        <div className="min-w-0">
          <p className="font-semibold">Pedido #{pedido.id}</p>
          <p className="truncate text-sm text-tinta-suave">{pedido.itens.map((item) => item.nome).join(", ")}</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline">{estadoPedidoRotulo(pedido.acompanhamento?.estado ?? "")}</Badge>
          <span className="font-semibold tabular-nums">{formatarPreco(pedido.totais.total ?? 0)}</span>
        </div>
      </div>

      {pedido.acompanhamento?.prazoContestacaoAte ? <p className="mt-3 text-sm text-tinta-suave">Você pode abrir a disputa até {formatarData(pedido.acompanhamento.prazoContestacaoAte)}.</p> : null}

      {pedido.demonstracao ? <p className="mt-4 rounded-lg bg-superficie-alt p-3 text-sm text-tinta-suave">Este pedido está em demonstração. A API do Back ainda não encaminha disputas nem guarda os arquivos.</p> : null}

      <form onSubmit={submeter} className="mt-6 flex flex-col gap-5">
        {etapa === "dados" ? (
          <>
            <FieldGroup>
              <FieldSet>
                <FieldLegend>Motivo da disputa</FieldLegend>
                <RadioGroup
                  name="motivo"
                  value={motivo}
                  onValueChange={(valor) => {
                    setMotivo(String(valor) as MotivoDisputa);
                    setAvisosConfirmados(false);
                    setErro(null);
                  }}
                  aria-label="Motivo da disputa"
                >
                  {MOTIVOS_DISPUTA.map((opcao) => (
                    <FieldLabel key={opcao.valor} className="items-center gap-2">
                      <RadioGroupItem value={opcao.valor} />
                      <span>{opcao.rotulo}</span>
                    </FieldLabel>
                  ))}
                </RadioGroup>
              </FieldSet>

              <Field>
                <FieldLabel htmlFor="descricao-disputa">Descrição da disputa</FieldLabel>
                <Textarea id="descricao-disputa" name="descricao" value={descricao} onChange={(evento) => setDescricao(evento.currentTarget.value.slice(0, LIMITES_DISPUTA.maxDescricao))} maxLength={LIMITES_DISPUTA.maxDescricao} rows={5} aria-describedby="descricao-ajuda" required />
                <FieldDescription id="descricao-ajuda">Conte o que aconteceu e quando percebeu o problema. Use de 10 a 2.000 caracteres.</FieldDescription>
                <p className="self-end text-xs tabular-nums text-tinta-suave">{descricao.length}/{LIMITES_DISPUTA.maxDescricao}</p>
              </Field>

              <Field>
                <FieldLabel htmlFor="anexos-disputa">Evidências</FieldLabel>
                <FieldDescription id="evidencias-ajuda" aria-live="polite">{orientacaoEvidencia(motivo)}</FieldDescription>
                <p className="text-sm text-tinta-suave">Até 5 fotos ou vídeos MP4, com no máximo 50 MB por arquivo.</p>
                <div>
                  <input ref={inputRef} id="anexos-disputa" name="arquivos" className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,video/mp4" multiple aria-label="Escolher fotos ou vídeos como evidência" aria-describedby="evidencias-ajuda" onChange={selecionarArquivos} />
                  <Button type="button" variant="outline" onClick={() => inputRef.current?.click()} disabled={arquivos.length >= LIMITES_DISPUTA.maxArquivos}>Escolher fotos ou vídeo</Button>
                </div>
                {arquivos.length ? (
                  <ul className="flex flex-col gap-3" aria-label="Evidências anexadas">
                    {arquivos.map((arquivo) => (
                      <li key={arquivo.chaveLocal} className="flex flex-col gap-2 rounded-lg border border-border p-3">
                        {arquivo.estado === "enviando" ? <Progress value={arquivo.progresso}><ProgressLabel>{arquivo.nome}</ProgressLabel><ProgressValue /></Progress> : <p className="text-sm font-medium">{arquivo.nome}</p>}
                        {arquivo.estado === "enviado" ? <p role="status" className="text-xs text-tinta-suave">Evidência enviada.</p> : null}
                        {arquivo.estado === "erro" ? <p role="alert" className="text-sm text-destrutivo">{arquivo.erro}</p> : null}
                        <div className="flex flex-wrap gap-3">
                          {arquivo.estado === "erro" ? <Button type="button" variant="outline" size="sm" onClick={() => enviarArquivo(arquivo.arquivo, arquivo.chaveLocal)}>Tentar enviar novamente</Button> : null}
                          <Button type="button" variant="ghost" size="sm" onClick={() => void removerArquivo(arquivo)}>Remover {arquivo.nome}</Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </Field>
            </FieldGroup>

            {erro ? <FieldError>{erro}</FieldError> : null}
            <div className="flex flex-wrap items-center gap-3">
              <Link href={`/conta/pedidos/${encodeURIComponent(id)}`} className={buttonVariants({ variant: "outline" })}>Cancelar</Link>
              <Button type="button" disabled={!motivo || descricao.trim().length < 10 || enviandoDisputa || arquivos.some((arquivo) => arquivo.estado === "enviando")} onClick={revisarDisputa}>Revisar disputa</Button>
            </div>
          </>
        ) : (
          <>
            <section aria-labelledby="revisao-disputa" className="flex flex-col gap-4 border-t border-border pt-4">
              <div>
                <h3 id="revisao-disputa" className="text-lg font-semibold">Revise antes de abrir</h3>
                <dl className="mt-3 grid gap-3 text-sm">
                  <div><dt className="text-tinta-suave">Motivo</dt><dd className="font-semibold">{MOTIVOS_DISPUTA.find((opcao) => opcao.valor === motivo)?.rotulo}</dd></div>
                  <div><dt className="text-tinta-suave">Descrição</dt><dd className="whitespace-pre-wrap">{descricao.trim()}</dd></div>
                  <div><dt className="text-tinta-suave">Evidências</dt><dd>{arquivos.length ? `${arquivos.length} arquivo${arquivos.length === 1 ? "" : "s"} enviado${arquivos.length === 1 ? "" : "s"}` : "Nenhum arquivo necessário para este motivo"}</dd></div>
                </dl>
              </div>

              <div className="border-t border-border pt-4 text-sm">
                <h4 className="font-semibold">Avisos sobre a disputa</h4>
                <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-tinta-suave">
                  <li>O acompanhamento continua pelo e-mail do ticket de suporte.</li>
                  <li>O frete de volta e o custo de análise serão descontados do valor retido do comprador, conforme a decisão da disputa.</li>
                </ul>
                <p className="mt-3 text-tinta-suave">A abertura da disputa não impede o exercício de direitos previstos em lei.</p>
              </div>

              <Field orientation="horizontal" className="items-start">
                <Checkbox id="avisos-disputa" checked={avisosConfirmados} onCheckedChange={(valor) => setAvisosConfirmados(Boolean(valor))} />
                <FieldLabel htmlFor="avisos-disputa" className="text-sm leading-relaxed">Li os avisos sobre o acompanhamento e os custos da disputa.</FieldLabel>
              </Field>
            </section>

            {erro ? <FieldError>{erro}</FieldError> : null}
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" disabled={enviandoDisputa} onClick={() => { setErro(null); setEtapa("dados"); }}>Voltar para editar</Button>
              <Button type="submit" disabled={!avisosConfirmados || enviandoDisputa}>
                {enviandoDisputa ? "Abrindo disputa…" : "Abrir disputa"}
              </Button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
