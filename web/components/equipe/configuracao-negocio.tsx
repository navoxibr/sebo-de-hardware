"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { atualizarConfiguracoesNegocioSchema, type ConfiguracaoEquipe, type ConfiguracoesNegocioEquipe } from "@/lib/api/equipe/contrato";

type ChaveConfiguracao = keyof ConfiguracoesNegocioEquipe;
type Alteracao = { campo: string; antes: string; depois: string };

const campos: {
  chave: ChaveConfiguracao;
  rotulo: string;
  unidade: string;
  minimo: number;
  maximo: number;
  passo: number;
  ajuda: string;
}[] = [
  { chave: "reservaMinutos", rotulo: "Prazo da reserva", unidade: "min", minimo: 5, maximo: 10_080, passo: 1, ajuda: "De 5 minutos a 7 dias. Sem valor, o prazo depende do Back." },
  { chave: "validadePropostaDias", rotulo: "Validade da proposta", unidade: "dias", minimo: 1, maximo: 30, passo: 1, ajuda: "De 1 a 30 dias corridos." },
  { chave: "rodadasProposta", rotulo: "Rodadas da proposta", unidade: "rodadas", minimo: 1, maximo: 5, passo: 1, ajuda: "De 1 a 5 rodadas por proposta." },
  { chave: "pisoPropostaPercentual", rotulo: "Piso padrão da proposta", unidade: "%", minimo: 50, maximo: 95, passo: 1, ajuda: "De 50% a 95% do preço anunciado, conforme o fluxo de venda." },
  { chave: "prazoPostagemDias", rotulo: "Prazo para postagem", unidade: "dias", minimo: 1, maximo: 30, passo: 1, ajuda: "De 1 a 30 dias corridos após a confirmação do pagamento." },
  { chave: "liberacaoAutomaticaDias", rotulo: "Liberação automática", unidade: "dias", minimo: 1, maximo: 30, passo: 1, ajuda: "De 1 a 30 dias após a entrega; depende de regra confirmada pelo Back." },
  { chave: "custoAnaliseDisputaCentavos", rotulo: "Custo da análise de disputa", unidade: "R$", minimo: 0, maximo: 10_000, passo: 0.01, ajuda: "De R$ 0,00 a R$ 10.000,00. O valor final aguarda confirmação." },
];

function valorInput(chave: ChaveConfiguracao, valor: number | null): string {
  if (valor === null) return "";
  return chave === "custoAnaliseDisputaCentavos" ? (valor / 100).toFixed(2) : String(valor);
}

function valorFormatado(chave: ChaveConfiguracao, valor: number | null): string {
  if (valor === null) return "Sem configuração";
  if (chave === "custoAnaliseDisputaCentavos") {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor / 100);
  }
  const unidade = campos.find((campo) => campo.chave === chave)?.unidade ?? "";
  return `${valor} ${unidade}`;
}

function formatarData(valor: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Bahia" }).format(new Date(valor));
}

export function ConfiguracaoNegocioForm({ configuracao }: { configuracao: ConfiguracaoEquipe }) {
  const router = useRouter();
  const [base, setBase] = useState(configuracao);
  const [valores, setValores] = useState(configuracao.configuracoesNegocio);
  const [motivo, setMotivo] = useState("");
  const [alteracoes, setAlteracoes] = useState<Alteracao[]>([]);
  const [erros, setErros] = useState<Partial<Record<ChaveConfiguracao | "motivo", string>>>({});
  const [mensagem, setMensagem] = useState("");
  const [aberto, setAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);

  function alterar(chave: ChaveConfiguracao, entrada: string) {
    const numero = entrada === "" ? null : chave === "custoAnaliseDisputaCentavos" ? Math.round(Number(entrada) * 100) : Number(entrada);
    setValores((atuais) => ({ ...atuais, [chave]: numero }));
    setErros((atuais) => ({ ...atuais, [chave]: undefined }));
    setMensagem("");
  }

  function revisar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setMensagem("");
    const resultado = atualizarConfiguracoesNegocioSchema.safeParse({ versaoEsperada: base.versao, configuracoesNegocio: valores, motivo });
    if (!resultado.success) {
      const novosErros: Partial<Record<ChaveConfiguracao | "motivo", string>> = {};
      for (const issue of resultado.error.issues) {
        const chave = issue.path.at(-1);
        if (typeof chave === "string" && (campos.some((campo) => campo.chave === chave) || chave === "motivo")) {
          novosErros[chave as ChaveConfiguracao | "motivo"] = issue.message;
        }
      }
      setErros(novosErros);
      return;
    }
    const diferencas = campos.flatMap((campo) => {
      const antes = base.configuracoesNegocio[campo.chave];
      const depois = valores[campo.chave];
      return antes === depois ? [] : [{ campo: campo.rotulo, antes: valorFormatado(campo.chave, antes), depois: valorFormatado(campo.chave, depois) }];
    });
    if (!diferencas.length) {
      setMensagem("Não há alterações para salvar.");
      return;
    }
    setAlteracoes(diferencas);
    setAberto(true);
  }

  async function confirmar() {
    setEnviando(true);
    setMensagem("");
    try {
      const resposta = await fetch("/api/equipe/configuracoes", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ versaoEsperada: base.versao, configuracoesNegocio: valores, motivo: motivo.trim() }),
      });
      const corpo = await resposta.json() as ConfiguracaoEquipe & { erro?: string };
      if (!resposta.ok) throw new Error(corpo.erro || "Não foi possível salvar as configurações.");
      setBase(corpo);
      setValores(corpo.configuracoesNegocio);
      setMotivo("");
      setAberto(false);
      setMensagem(`Alterações salvas no mock por ${corpo.atualizadaPor}. Nenhuma regra foi enviada à API real.`);
      router.refresh();
    } catch (falha) {
      setAberto(false);
      setMensagem(falha instanceof Error ? falha.message : "Não foi possível salvar as configurações.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby="titulo-configuracoes">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 id="titulo-configuracoes" className="font-heading text-h1 [text-wrap:balance]">Configurações de negócio</h1><p className="mt-2 text-tinta-suave [text-wrap:pretty]">Revise prazos e limites usados nos fluxos de venda.</p></div>
        <p className="text-sm text-tinta-suave">Última alteração: {formatarData(base.atualizadaEm)} · {base.atualizadaPor}</p>
      </div>
      <p className="mt-5 rounded-md border border-borda bg-superficie-alt px-4 py-3 text-sm text-tinta-suave">Valores operacionais sem confirmação do Back ficam vazios. Os ajustes desta tela são de demonstração e não controlam vendas reais.</p>

      <div className="mt-6 border-y border-borda py-4">
        <h2 className="font-semibold">Pix</h2>
        <p className="mt-2 text-sm text-tinta-suave">Desconto atual: <span className="font-medium tabular-nums text-tinta">{Math.round(base.regras.descontoPix * 100)}%</span>. A alteração fica em <Link className="font-medium text-petroleo underline underline-offset-4" href="/admin/regras">Regras e cupons</Link>, para manter uma única fonte do valor.</p>
      </div>

      <form onSubmit={revisar} noValidate className="mt-6">
        <FieldGroup className="max-w-5xl">
          <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
            {campos.map((campo) => (
              <Field key={campo.chave} data-invalid={Boolean(erros[campo.chave])}>
                <FieldLabel htmlFor={campo.chave}>{campo.rotulo}</FieldLabel>
                <InputGroup>
                  {campo.chave === "custoAnaliseDisputaCentavos" ? <InputGroupAddon>R$</InputGroupAddon> : null}
                  <InputGroupInput
                    id={campo.chave}
                    name={campo.chave}
                    type="number"
                    inputMode={campo.chave === "custoAnaliseDisputaCentavos" ? "decimal" : "numeric"}
                    min={campo.minimo}
                    max={campo.maximo}
                    step={campo.passo}
                    value={valorInput(campo.chave, valores[campo.chave])}
                    aria-invalid={Boolean(erros[campo.chave])}
                    aria-describedby={`${campo.chave}-ajuda${erros[campo.chave] ? ` ${campo.chave}-erro` : ""}`}
                    onChange={(evento) => alterar(campo.chave, evento.target.value)}
                  />
                  {campo.chave !== "custoAnaliseDisputaCentavos" ? <InputGroupAddon align="inline-end">{campo.unidade}</InputGroupAddon> : null}
                </InputGroup>
                <FieldDescription id={`${campo.chave}-ajuda`}>{campo.ajuda}</FieldDescription>
                {erros[campo.chave] ? <p id={`${campo.chave}-erro`} role="alert" className="text-sm text-destructive">{erros[campo.chave]}</p> : null}
              </Field>
            ))}
          </div>
          <Field data-disabled="true" orientation="horizontal" className="max-w-2xl items-start border-t border-borda pt-4">
            <input id="publicacao-paga" type="checkbox" checked={base.publicacaoPagaHabilitada} disabled readOnly className="mt-1 size-4 accent-petroleo" />
            <div><FieldLabel htmlFor="publicacao-paga">Publicação paga de destaques</FieldLabel><FieldDescription>Desligada por padrão (D9) até a equipe confirmar o modelo de venda. A publicação não pode ser ativada neste painel.</FieldDescription></div>
          </Field>
        </FieldGroup>
        <Field className="mt-6 max-w-2xl" data-invalid={Boolean(erros.motivo)}>
          <FieldLabel htmlFor="motivo-configuracao">Motivo da alteração</FieldLabel>
          <Textarea id="motivo-configuracao" name="motivo" value={motivo} onChange={(evento) => { setMotivo(evento.target.value); setErros((atuais) => ({ ...atuais, motivo: undefined })); }} minLength={10} maxLength={500} required rows={3} aria-invalid={Boolean(erros.motivo)} aria-describedby={erros.motivo ? "motivo-configuracao-erro" : undefined} placeholder="Explique por que este limite precisa mudar…" />
          {erros.motivo ? <p id="motivo-configuracao-erro" role="alert" className="text-sm text-destructive">{erros.motivo}</p> : null}
        </Field>
        {mensagem ? <p role="status" className="mt-3 text-sm text-tinta-suave">{mensagem}</p> : null}
        <Button type="submit" className="mt-4">Revisar configurações</Button>
      </form>

      <section aria-labelledby="titulo-historico-configuracoes" className="mt-10">
        <h2 id="titulo-historico-configuracoes" className="font-heading text-h2">Histórico de alterações</h2>
        <p className="mt-2 text-sm text-tinta-suave">Cada registro inclui o campo, os valores, o motivo, o autor e a data.</p>
        {base.historicoAlteracoes.length ? (
          <div className="mt-4">
            <Table>
              <caption className="sr-only">Alterações de regras e configurações de negócio</caption>
              <TableHeader><TableRow><TableHead>Campo</TableHead><TableHead>Antes</TableHead><TableHead>Depois</TableHead><TableHead>Alterado por e quando</TableHead><TableHead>Motivo</TableHead></TableRow></TableHeader>
              <TableBody>{base.historicoAlteracoes.map((item) => <TableRow key={item.id}><TableHead scope="row" className="whitespace-normal">{item.campo}</TableHead><TableCell className="whitespace-normal tabular-nums">{item.antes}</TableCell><TableCell className="whitespace-normal tabular-nums">{item.depois}</TableCell><TableCell className="whitespace-normal"><span className="block font-medium">{item.alteradoPor}</span><time className="text-tinta-suave" dateTime={item.alteradoEm}>{formatarData(item.alteradoEm)}</time></TableCell><TableCell className="min-w-48 whitespace-normal break-words">{item.motivo}</TableCell></TableRow>)}</TableBody>
            </Table>
          </div>
        ) : <p className="mt-4 border-y border-borda py-5 text-sm text-tinta-suave">Ainda não há alterações registradas neste mock.</p>}
      </section>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Confirmar configurações</DialogTitle><DialogDescription>Confira os valores antes de salvar no mock.</DialogDescription></DialogHeader>
          <Table>
            <TableHeader><TableRow><TableHead>Campo</TableHead><TableHead>Antes</TableHead><TableHead>Depois</TableHead></TableRow></TableHeader>
            <TableBody>{alteracoes.map((item) => <TableRow key={item.campo}><TableHead scope="row" className="whitespace-normal">{item.campo}</TableHead><TableCell className="whitespace-normal">{item.antes}</TableCell><TableCell className="whitespace-normal">{item.depois}</TableCell></TableRow>)}</TableBody>
          </Table>
          <p className="break-words text-sm"><span className="font-medium">Motivo:</span> {motivo}</p>
          <DialogFooter><Button type="button" variant="outline" onClick={() => setAberto(false)} disabled={enviando}>Voltar</Button><Button type="button" onClick={confirmar} disabled={enviando}>{enviando ? "Salvando…" : "Confirmar mudanças"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
