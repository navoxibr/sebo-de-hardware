"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import type { CarteiraResposta, SaqueResposta } from "@/lib/carteira/contrato";
import { formatarPreco } from "@/lib/format";

type Verificacao = CarteiraResposta["verificacao"];
type ChavePix = CarteiraResposta["chavePix"];

function paraCentavos(valor: string): number | null {
  const texto = valor.trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(texto)) return null;
  const [reais, centavos = ""] = texto.split(".");
  const resultado = Number(reais) * 100 + Number((centavos + "00").slice(0, 2));
  return Number.isSafeInteger(resultado) ? resultado : null;
}

export function Saque({
  saldoDisponivel,
  chavePix,
  verificacao,
  onSolicitar,
  onConcluido,
}: {
  saldoDisponivel: number;
  chavePix: ChavePix;
  verificacao: Verificacao;
  onSolicitar: (valor: number, chaveIdempotencia: string) => Promise<SaqueResposta>;
  onConcluido: () => void;
}) {
  const [valor, setValor] = useState("");
  const [valorRevisao, setValorRevisao] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [aberto, setAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const enviandoRef = useRef(false);
  const idempotenciaRef = useRef<{ chave: string; valor: number } | null>(null);

  function revisar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const centavos = paraCentavos(valor);
    if (centavos === null || centavos < 100) {
      setErro("Digite um valor de pelo menos R$ 1,00, com no máximo 2 casas decimais.");
      document.getElementById("saque-valor")?.focus();
      return;
    }
    if (centavos > saldoDisponivel) {
      setErro("O valor informado supera o saldo disponível.");
      document.getElementById("saque-valor")?.focus();
      return;
    }
    setErro(null);
    setErroEnvio(null);
    setValorRevisao(centavos);
    setAberto(true);
  }

  async function confirmar() {
    if (enviandoRef.current) return;
    enviandoRef.current = true;
    setEnviando(true);
    setErroEnvio(null);
    const atual = idempotenciaRef.current;
    const chaveIdempotencia = atual?.valor === valorRevisao ? atual.chave : crypto.randomUUID();
    idempotenciaRef.current = { chave: chaveIdempotencia, valor: valorRevisao };
    try {
      const saque = await onSolicitar(valorRevisao, chaveIdempotencia);
      idempotenciaRef.current = null;
      setAberto(false);
      setValor("");
      const estado = saque.status === "em_processamento" ? "em processamento" : saque.status === "pago" ? "pago" : "falhou";
      setMensagem(`Saque de ${formatarPreco(saque.valor)} recebido. Estado: ${estado}.`);
      onConcluido();
    } catch (falha) {
      setErroEnvio(falha instanceof Error ? falha.message : "Não foi possível enviar o saque. Tente novamente.");
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  const verificado = verificacao.status === "aprovado" && verificacao.cpfVerificado;

  return (
    <section aria-labelledby="titulo-saque" className="min-w-0">
      <h3 id="titulo-saque" className="text-lg font-semibold">Solicitar saque</h3>
      <p className="mt-2 text-sm text-tinta-suave">Saldo disponível: <strong className="font-semibold tabular-nums text-tinta">{formatarPreco(saldoDisponivel)}</strong></p>
      {!verificado ? (
        <p className="mt-4 text-sm text-tinta-suave">O pedido de saque fica disponível após a aprovação da verificação.</p>
      ) : !chavePix ? (
        <p className="mt-4 max-w-[40ch] text-sm text-tinta-suave">Cadastre o CPF verificado como chave Pix para continuar. <a className="text-petroleo underline underline-offset-4" href="#titulo-chave-pix">Ir para a chave Pix</a></p>
      ) : (
        <form className="mt-4 flex flex-col items-start gap-3" onSubmit={revisar} noValidate>
          <FieldGroup>
            <Field data-invalid={Boolean(erro)}>
              <FieldLabel htmlFor="saque-valor">Valor do saque</FieldLabel>
              <InputGroup>
                <InputGroupAddon align="inline-start"><InputGroupText>R$</InputGroupText></InputGroupAddon>
                <InputGroupInput id="saque-valor" name="valor" type="text" inputMode="decimal" autoComplete="off" maxLength={14} placeholder="0,00" value={valor} aria-invalid={Boolean(erro)} aria-describedby={erro ? "saque-valor-erro" : "saque-valor-ajuda"} onChange={(evento) => {
                  const novoValor = evento.target.value;
                  const novoCentavos = paraCentavos(novoValor);
                  if (idempotenciaRef.current && novoCentavos !== idempotenciaRef.current.valor) idempotenciaRef.current = null;
                  setValor(novoValor);
                  setErro(null);
                  setMensagem(null);
                }} />
              </InputGroup>
              <FieldDescription id="saque-valor-ajuda">O pedido usa a chave Pix cadastrada e aparece como em processamento até a resposta do serviço.</FieldDescription>
              {erro ? <p id="saque-valor-erro" className="text-sm text-destructive" role="alert">{erro}</p> : null}
            </Field>
          </FieldGroup>
          <Button type="submit"><ArrowRight data-icon="inline-end" aria-hidden="true" /> Revisar saque</Button>
          {mensagem ? <p role="status" aria-live="polite" className="text-sm text-tinta-suave">{mensagem}</p> : null}
        </form>
      )}

      <Dialog open={aberto} onOpenChange={(proximo) => { if (!enviando) setAberto(proximo); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmar saque</DialogTitle>
            <DialogDescription>Revise os dados. O envio fica protegido por uma chave idempotente.</DialogDescription>
          </DialogHeader>
          <dl className="grid gap-3 rounded-lg border border-border bg-superficie-alt p-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2"><dt>Valor</dt><dd className="font-semibold tabular-nums">{formatarPreco(valorRevisao)}</dd></div>
            <div className="flex flex-wrap justify-between gap-2"><dt>Saldo disponível</dt><dd className="tabular-nums">{formatarPreco(saldoDisponivel)}</dd></div>
            <div className="flex flex-wrap justify-between gap-2"><dt>Destino</dt><dd className="font-medium tabular-nums">CPF · {chavePix?.mascarada}</dd></div>
          </dl>
          {erroEnvio ? <p role="alert" className="text-sm text-destructive">{erroEnvio}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={enviando} onClick={() => setAberto(false)}>Voltar</Button>
            <Button type="button" disabled={enviando} onClick={() => void confirmar()}>{enviando ? "Enviando…" : "Confirmar saque"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
