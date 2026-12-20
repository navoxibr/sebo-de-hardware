"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel, FieldSet, FieldLegend } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { atualizarConfiguracaoSchema, type ConfiguracaoEquipe, type CupomEquipe } from "@/lib/api/equipe/contrato";

type Alteracao = { campo: string; antes: string; depois: string };
type MeioPagamento = ConfiguracaoEquipe["regras"]["meiosPagamento"][number];

const meios: { valor: MeioPagamento; rotulo: string }[] = [
  { valor: "pix", rotulo: "Pix" },
  { valor: "cartao", rotulo: "Cartão" },
  { valor: "boleto", rotulo: "Boleto" },
];

function formatarCupons(cupons: CupomEquipe[]): string {
  return cupons.map((cupom) => `${cupom.codigo}: ${cupom.percentual}% · mínimo R$ ${(cupom.minimoCentavos / 100).toFixed(2)} · ${cupom.ativo ? "ativo" : "pausado"}`).join("; ");
}

function listarAlteracoes(antes: ConfiguracaoEquipe, depois: ConfiguracaoEquipe["regras"], cupons: CupomEquipe[]): Alteracao[] {
  const itens: Alteracao[] = [
    { campo: "Desconto Pix", antes: `${Math.round(antes.regras.descontoPix * 100)}%`, depois: `${Math.round(depois.descontoPix * 100)}%` },
    { campo: "Prazo de contestação", antes: `${antes.regras.prazoContestacaoDias} dias`, depois: `${depois.prazoContestacaoDias} dias` },
    { campo: "Expiração do Pix", antes: `${antes.regras.expiracaoPixHoras} h`, depois: `${depois.expiracaoPixHoras} h` },
    { campo: "Vencimento do boleto", antes: `${antes.regras.vencimentoBoletoDiasUteis} dias úteis`, depois: `${depois.vencimentoBoletoDiasUteis} dias úteis` },
    { campo: "Meios de pagamento", antes: antes.regras.meiosPagamento.join(", "), depois: depois.meiosPagamento.join(", ") },
    { campo: "Parcelas", antes: antes.regras.parcelas.map((parcela) => `${parcela.quantidade}x ${parcela.taxaJuros}%`).join(", "), depois: depois.parcelas.map((parcela) => `${parcela.quantidade}x ${parcela.taxaJuros}%`).join(", ") },
    { campo: "Cupons", antes: formatarCupons(antes.cupons), depois: formatarCupons(cupons) },
  ];
  return itens.filter((item) => item.antes !== item.depois);
}

export function ConfiguracaoEquipeForm({ configuracao, abaInicial }: { configuracao: ConfiguracaoEquipe; abaInicial: "regras" | "cupons" }) {
  const router = useRouter();
  const [base, setBase] = useState(configuracao);
  const [regras, setRegras] = useState(configuracao.regras);
  const [cupons, setCupons] = useState(configuracao.cupons);
  const [aba, setAba] = useState(abaInicial);
  const [motivo, setMotivo] = useState("");
  const [alteracoes, setAlteracoes] = useState<Alteracao[]>([]);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [aberto, setAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);

  function atualizarCupom(id: string, atualizacao: Partial<CupomEquipe>) {
    setCupons((atuais) => atuais.map((cupom) => cupom.id === id ? { ...cupom, ...atualizacao } : cupom));
  }

  function mudarAba(valor: string | number) {
    if (typeof valor !== "string" || (valor !== "regras" && valor !== "cupons")) return;
    setAba(valor);
    router.replace(`/admin/regras?aba=${valor}`, { scroll: false });
  }

  function revisar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro("");
    setSucesso("");
    const diferencas = listarAlteracoes(base, regras, cupons);
    if (!diferencas.length) {
      setErro("Não há alterações para salvar.");
      return;
    }
    const validacao = atualizarConfiguracaoSchema.safeParse({ versaoEsperada: base.versao, regras, cupons, motivo });
    if (!validacao.success) {
      setErro(validacao.error.issues[0]?.message || "Confira os valores e tente novamente.");
      return;
    }
    setAlteracoes(diferencas);
    setAberto(true);
  }

  async function confirmar() {
    setErro("");
    setEnviando(true);
    try {
      const resposta = await fetch("/api/equipe/regras", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ versaoEsperada: base.versao, regras, cupons, motivo: motivo.trim() }),
      });
      const corpo = await resposta.json() as ConfiguracaoEquipe & { erro?: string };
      if (!resposta.ok) throw new Error(corpo.erro || "Não foi possível atualizar as regras.");
      setBase(corpo);
      setRegras(corpo.regras);
      setCupons(corpo.cupons);
      setMotivo("");
      setAberto(false);
      setSucesso(`Configuração salva no mock por ${corpo.atualizadaPor}. Nenhuma regra foi enviada à API real.`);
      router.refresh();
    } catch (falha) {
      setAberto(false);
      setErro(falha instanceof Error ? falha.message : "Não foi possível atualizar as regras.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby="titulo-regras">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 id="titulo-regras" className="font-heading text-h1">Regras e cupons</h1><p className="mt-2 text-tinta-suave">Revise os valores comerciais e confirme cada mudança antes de salvar.</p></div><p className="text-sm text-tinta-suave">Última alteração: {new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Bahia" }).format(new Date(base.atualizadaEm))} · {base.atualizadaPor}</p></div>
      <p className="mt-5 rounded-md border border-borda bg-superficie-alt px-4 py-3 text-sm text-tinta-suave">Valores de demonstração. As mudanças ficam no mock em memória deste servidor e aguardam os endpoints do Back antes de controlar checkout ou cupons reais.</p>
      <form onSubmit={revisar} className="mt-6">
        <Tabs value={aba} onValueChange={mudarAba}>
          <TabsList aria-label="Configuração comercial" variant="line" className="w-full justify-start border-b border-borda">
            <TabsTrigger value="regras">Regras comerciais</TabsTrigger>
            <TabsTrigger value="cupons">Cupons</TabsTrigger>
          </TabsList>
          <TabsContent value="regras" className="pt-5">
            <FieldGroup className="max-w-4xl">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field><FieldLabel htmlFor="desconto-pix">Desconto Pix (%)</FieldLabel><Input id="desconto-pix" type="number" min="0" max="50" step="1" value={String(Math.round(regras.descontoPix * 100))} onChange={(evento) => setRegras((atual) => ({ ...atual, descontoPix: Number(evento.target.value || 0) / 100 }))} /></Field>
                <Field><FieldLabel htmlFor="prazo-disputa">Prazo de contestação (dias)</FieldLabel><Input id="prazo-disputa" type="number" min="1" max="30" step="1" value={String(regras.prazoContestacaoDias)} onChange={(evento) => setRegras((atual) => ({ ...atual, prazoContestacaoDias: Number(evento.target.value || 0) }))} /></Field>
                <Field><FieldLabel htmlFor="expiracao-pix">Expiração do Pix (horas)</FieldLabel><Input id="expiracao-pix" type="number" min="0.5" max="24" step="0.5" value={String(regras.expiracaoPixHoras)} onChange={(evento) => setRegras((atual) => ({ ...atual, expiracaoPixHoras: Number(evento.target.value || 0) }))} /></Field>
                <Field><FieldLabel htmlFor="boleto-dias">Vencimento do boleto (dias úteis)</FieldLabel><Input id="boleto-dias" type="number" min="1" max="10" step="1" value={String(regras.vencimentoBoletoDiasUteis)} onChange={(evento) => setRegras((atual) => ({ ...atual, vencimentoBoletoDiasUteis: Number(evento.target.value || 0) }))} /></Field>
              </div>
              <FieldSet>
                <FieldLegend>Meios de pagamento ativos</FieldLegend>
                <div className="flex flex-wrap gap-x-5 gap-y-3">
                  {meios.map((meio) => <Field key={meio.valor} orientation="horizontal" className="items-center"><Checkbox id={`meio-${meio.valor}`} checked={regras.meiosPagamento.includes(meio.valor)} onCheckedChange={(marcado) => setRegras((atual) => ({ ...atual, meiosPagamento: marcado ? [...new Set([...atual.meiosPagamento, meio.valor])] : atual.meiosPagamento.filter((item) => item !== meio.valor) }))} /><FieldLabel htmlFor={`meio-${meio.valor}`}>{meio.rotulo}</FieldLabel></Field>)}
                </div>
              </FieldSet>
              <FieldSet>
                <FieldLegend>Juros por quantidade de parcelas (%)</FieldLegend>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {regras.parcelas.map((parcela, indice) => <Field key={parcela.quantidade}><FieldLabel htmlFor={`juros-${parcela.quantidade}`}>{parcela.quantidade}x</FieldLabel><Input id={`juros-${parcela.quantidade}`} type="number" min="0" max="200" step="0.1" value={String(parcela.taxaJuros)} onChange={(evento) => setRegras((atual) => ({ ...atual, parcelas: atual.parcelas.map((item, posicao) => posicao === indice ? { ...item, taxaJuros: Number(evento.target.value || 0) } : item) }))} /></Field>)}
                </div>
              </FieldSet>
            </FieldGroup>
          </TabsContent>
          <TabsContent value="cupons" className="pt-5">
            <div className="flex flex-col gap-5">
              {cupons.map((cupom) => <fieldset key={cupom.id} className="flex flex-col gap-4 border-y border-borda py-4"><legend className="font-semibold">Cupom {cupom.codigo}</legend><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Field><FieldLabel htmlFor={`codigo-${cupom.id}`}>Código</FieldLabel><Input id={`codigo-${cupom.id}`} autoComplete="off" maxLength={24} value={cupom.codigo} onChange={(evento) => atualizarCupom(cupom.id, { codigo: evento.target.value.toLocaleUpperCase("pt-BR") })} /></Field><Field><FieldLabel htmlFor={`percentual-${cupom.id}`}>Desconto (%)</FieldLabel><Input id={`percentual-${cupom.id}`} type="number" min="0" max="80" step="0.5" value={String(cupom.percentual)} onChange={(evento) => atualizarCupom(cupom.id, { percentual: Number(evento.target.value || 0) })} /></Field><Field><FieldLabel htmlFor={`minimo-${cupom.id}`}>Pedido mínimo (R$)</FieldLabel><Input id={`minimo-${cupom.id}`} type="number" min="0" max="1000000" step="0.01" value={(cupom.minimoCentavos / 100).toFixed(2)} onChange={(evento) => atualizarCupom(cupom.id, { minimoCentavos: Math.round(Number(evento.target.value || 0) * 100) })} /></Field><Field orientation="horizontal" className="items-end pb-2"><Checkbox id={`ativo-${cupom.id}`} checked={cupom.ativo} onCheckedChange={(ativo) => atualizarCupom(cupom.id, { ativo: Boolean(ativo) })} /><FieldLabel htmlFor={`ativo-${cupom.id}`}>Ativo</FieldLabel></Field></div></fieldset>)}
            </div>
          </TabsContent>
        </Tabs>
        <Field className="mt-6 max-w-2xl"><FieldLabel htmlFor="motivo-regra">Motivo da alteração</FieldLabel><Textarea id="motivo-regra" value={motivo} onChange={(evento) => setMotivo(evento.target.value)} minLength={10} maxLength={500} required rows={3} placeholder="Registre por que a regra ou o cupom está sendo alterado…" /></Field>
        {erro ? <p role="alert" className="mt-3 text-sm text-destructive">{erro}</p> : null}
        {sucesso ? <p role="status" className="mt-3 text-sm text-sucesso">{sucesso}</p> : null}
        <Button type="submit" className="mt-4">Revisar alterações</Button>
      </form>
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Confirmar mudanças comerciais</DialogTitle><DialogDescription>Confira os valores atuais e os novos antes de salvar.</DialogDescription></DialogHeader>
          <div className="max-h-[55vh] overflow-y-auto rounded-md border border-borda">
            <table className="w-full text-left text-sm"><thead><tr className="border-b border-borda bg-superficie-alt"><th scope="col" className="p-3">Campo</th><th scope="col" className="p-3">Antes</th><th scope="col" className="p-3">Depois</th></tr></thead><tbody>{alteracoes.map((item) => <tr key={item.campo} className="border-b border-borda last:border-0"><th scope="row" className="p-3 align-top font-medium">{item.campo}</th><td className="max-w-52 whitespace-pre-wrap break-words p-3 align-top">{item.antes || "—"}</td><td className="max-w-52 whitespace-pre-wrap break-words p-3 align-top">{item.depois || "—"}</td></tr>)}</tbody></table>
          </div>
          <p className="break-words text-sm"><span className="font-medium">Motivo:</span> {motivo}</p>
          <DialogFooter><Button type="button" variant="outline" onClick={() => setAberto(false)} disabled={enviando}>Voltar</Button><Button type="button" onClick={confirmar} disabled={enviando}>{enviando ? "Salvando…" : "Confirmar mudanças"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
