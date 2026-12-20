"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Texto } from "@/components/ui/campo-texto";
import { ResumoPedido } from "./resumo-pedido";
import { useProdutos } from "@/hooks/use-produtos-carrinho";
import { useLoja } from "@/lib/carrinho";
import { formatarCep, formatarCpf, formatarPreco } from "@/lib/format";
import { CUPONS, FRETES, calcularTotais, gerarIdPedido, type FormaEnvio, type Pagamento, type Totais } from "@/lib/pedido";
import { parcelasParaTotal } from "@/lib/api/precificar";
import type { Regras } from "@/lib/api/regras";
import { esquemaCheckout, type DadosCheckout } from "@/lib/validacao";
import { produtoEstaDisponivel, type Produto } from "@/lib/types";

const opcao =
  "flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-papel p-4 has-data-checked:border-2 has-data-checked:border-petroleo";

export function Formulario({ regras }: { regras: Regras }) {
  const router = useRouter();
  const slugs = useLoja((s) => s.itens);
  const registrarPedido = useLoja((s) => s.registrarPedido);
  const remover = useLoja((s) => s.remover);
  const { produtos, carregando } = useProdutos(slugs);
  const disponiveis = produtos.filter((p) => produtoEstaDisponivel(p.status));

  const [cupomTexto, setCupomTexto] = useState("");
  const [cupom, setCupom] = useState<string | undefined>();
  const [cupomErro, setCupomErro] = useState<string | null>(null);
  const [cepEstado, setCepEstado] = useState<"parado" | "buscando" | "erro">("parado");
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<DadosCheckout>({
    resolver: zodResolver(esquemaCheckout),
    mode: "onTouched",
    defaultValues: {
      envio: "pac",
      pagamento: regras.meiosPagamento.includes("pix") ? "pix" : regras.meiosPagamento[0],
      parcelas: String(regras.parcelas[0]?.quantidade ?? 1),
      uf: "",
      complemento: "",
    },
  });

  const pagamento = useWatch({ control, name: "pagamento" }) as Pagamento;
  const envio = useWatch({ control, name: "envio" }) as FormaEnvio;
  const quantidadeSelecionada = useWatch({ control, name: "parcelas" });
  const totais = calcularTotais(disponiveis, pagamento, envio, cupom);
  const opcoesParcelas = parcelasParaTotal(totais.total, regras);
  const parcelaSelecionada = opcoesParcelas.find((parcela) => parcela.quantidade === Number(quantidadeSelecionada));
  const totalComJuros = pagamento === "cartao" && parcelaSelecionada
    ? parcelaSelecionada.valor * parcelaSelecionada.quantidade
    : totais.total;
  const totaisComParcelas: Totais = {
    ...totais,
    juros: totalComJuros - totais.total,
    total: totalComJuros,
  };
  const maiorParcela = regras.parcelas.at(-1);

  async function buscarCep(valor: string) {
    const d = valor.replace(/\D/g, "");
    if (d.length !== 8) {
      setCepEstado("parado");
      return;
    }
    setCepEstado("buscando");
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
      const j = (await r.json()) as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
      if (j.erro) {
        setCepEstado("erro");
        return;
      }
      const opts = { shouldValidate: true } as const;
      setValue("rua", j.logradouro ?? "", opts);
      setValue("bairro", j.bairro ?? "", opts);
      setValue("cidade", j.localidade ?? "", opts);
      setValue("uf", j.uf ?? "", opts);
      setCepEstado("parado");
      setFocus("numero");
    } catch {
      setCepEstado("erro");
    }
  }

  function aplicarCupom() {
    const codigo = cupomTexto.trim().toUpperCase();
    if (CUPONS[codigo]) {
      setCupom(codigo);
      setCupomErro(null);
    } else {
      setCupom(undefined);
      setCupomErro("Esse cupom não existe ou já venceu. Confira o código.");
    }
  }

  async function enviar(dados: DadosCheckout) {
    setErroGeral(null);
    // Peça única: confere de novo se ninguém levou antes de finalizar.
    try {
      const r = await fetch(`/api/produtos?slugs=${encodeURIComponent(slugs.join(","))}`);
      const { produtos: atuais } = (await r.json()) as { produtos: Produto[] };
      const indisponiveis = atuais.filter((p) => !produtoEstaDisponivel(p.status));
      if (indisponiveis.length > 0) {
        indisponiveis.forEach((p) => remover(p.slug));
        setErroGeral(
          `${indisponiveis.map((p) => `${p.marca} ${p.modelo}`).join(", ")} ficou indisponível enquanto você finalizava e saiu do carrinho. Confira o resumo e continue.`,
        );
        return;
      }
    } catch {
      setErroGeral("Não deu para confirmar a disponibilidade das peças. Tente de novo em instantes.");
      return;
    }

    const id = gerarIdPedido();
    registrarPedido({
      id,
      criadoEm: new Date().toISOString(),
      pagamento: dados.pagamento,
      envio: dados.envio,
      ...(dados.pagamento === "cartao" ? { parcelas: Number(dados.parcelas) } : {}),
      cupom,
      itens: disponiveis.map((p) => ({
        slug: p.slug,
        nome: `${p.marca} ${p.modelo}`,
        valor: dados.pagamento === "pix" ? p.precoPix : p.preco,
      })),
      totais: totaisComParcelas,
      contato: { email: dados.email, nome: dados.nome },
      endereco: `${dados.rua}, ${dados.numero}${dados.complemento ? ` ${dados.complemento}` : ""} · ${dados.bairro}, ${dados.cidade}/${dados.uf} · CEP ${dados.cep}`,
      status: dados.pagamento === "cartao" ? "pago" : "aguardando-pagamento",
    });
    router.push(`/pedido/${id}/obrigado`);
  }

  if (slugs.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">Seu carrinho está vazio.</h2>
        <p>Escolha uma peça antes de finalizar a compra.</p>
        <Link href="/busca?ordenar=recentes" className={buttonVariants({ size: "lg" })}>Ver o que chegou</Link>
      </div>
    );
  }
  if (carregando) return <p role="status">Carregando…</p>;
  if (disponiveis.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">As peças do carrinho foram vendidas.</h2>
        <p>Cada peça é única e outra pessoa levou. Veja o que chegou essa semana.</p>
        <Link href="/busca?ordenar=recentes" className={buttonVariants({ size: "lg" })}>Ver o que chegou</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
      <details className="rounded-xl border border-border bg-papel p-4 lg:hidden">
        <summary className="flex cursor-pointer items-center justify-between font-semibold">
          <span>Ver resumo do pedido</span>
          <span className="tabular-nums">{formatarPreco(totais.total)}</span>
        </summary>
        <div className="mt-4"><ResumoPedido produtos={disponiveis} totais={totaisComParcelas} pagamento={pagamento} /></div>
      </details>

      <form onSubmit={handleSubmit(enviar)} noValidate aria-label="Finalizar compra" className="flex flex-col gap-10">
        {erroGeral ? (
          <p role="alert" className="rounded-xl bg-destructive p-4 text-sm font-medium text-papel">{erroGeral}</p>
        ) : null}

        <FieldSet>
          <FieldLegend className="font-display! text-2xl! font-extrabold">Contato</FieldLegend>
          <FieldGroup>
            <Texto id="email" rotulo="E-mail" type="email" autoComplete="email" spellCheck={false} placeholder="nome@exemplo.com" erro={errors.email?.message} {...register("email")} />
          </FieldGroup>
        </FieldSet>

        <FieldSet>
          <FieldLegend className="font-display! text-2xl! font-extrabold">Entrega</FieldLegend>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Texto id="nome" rotulo="Nome completo" autoComplete="name" erro={errors.nome?.message} {...register("nome")} />
              <Texto
                id="cpf"
                rotulo="CPF"
                inputMode="numeric"
                autoComplete="off"
                placeholder="000.000.000-00"
                erro={errors.cpf?.message}
                {...register("cpf", { onChange: (e) => setValue("cpf", formatarCpf(e.target.value), { shouldValidate: !!errors.cpf }) })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
              <Field data-invalid={errors.cep || cepEstado === "erro" ? true : undefined}>
                <FieldLabel htmlFor="cep">CEP</FieldLabel>
                <Input
                  id="cep"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="00000-000"
                  aria-invalid={!!errors.cep || cepEstado === "erro"}
                  aria-describedby="cep-msg"
                  className="h-11 rounded-xl bg-papel px-4"
                  {...register("cep", {
                    onChange: (e) => {
                      const v = formatarCep(e.target.value);
                      setValue("cep", v, { shouldValidate: !!errors.cep });
                      void buscarCep(v);
                    },
                  })}
                />
                <div id="cep-msg" aria-live="polite">
                  {cepEstado === "buscando" ? <p className="text-sm text-tinta-suave">Buscando endereço…</p> : null}
                  {cepEstado === "erro" ? <FieldError>Não achamos esse CEP. Confira os números ou preencha o endereço.</FieldError> : null}
                  {errors.cep ? <FieldError>{errors.cep.message}</FieldError> : null}
                </div>
              </Field>
              <Texto id="rua" rotulo="Endereço" autoComplete="address-line1" erro={errors.rua?.message} {...register("rua")} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Texto id="numero" rotulo="Número" autoComplete="off" erro={errors.numero?.message} {...register("numero")} />
              <Texto id="complemento" rotulo="Complemento (opcional)" autoComplete="address-line2" className="sm:col-span-2" {...register("complemento")} />
            </div>
            <div className="grid gap-4 sm:grid-cols-[2fr_2fr_1fr]">
              <Texto id="bairro" rotulo="Bairro" autoComplete="address-level3" erro={errors.bairro?.message} {...register("bairro")} />
              <Texto id="cidade" rotulo="Cidade" autoComplete="address-level2" erro={errors.cidade?.message} {...register("cidade")} />
              <Texto id="uf" rotulo="UF" autoComplete="address-level1" maxLength={2} erro={errors.uf?.message} {...register("uf", { onChange: (e) => setValue("uf", e.target.value.toUpperCase(), { shouldValidate: !!errors.uf }) })} />
            </div>
          </FieldGroup>

          <Controller
            control={control}
            name="envio"
            render={({ field }) => (
              <RadioGroup value={field.value} onValueChange={field.onChange} className="mt-2 gap-2" aria-label="Forma de envio">
                {(Object.entries(FRETES) as [FormaEnvio, (typeof FRETES)[FormaEnvio]][]).map(([v, f]) => (
                  <label key={v} className={opcao}>
                    <RadioGroupItem value={v} />
                    <span className="flex-1">
                      <span className="block font-semibold">{f.nome}</span>
                      <span className="text-sm text-tinta-suave">{f.prazo}</span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatarPreco(f.valor)}</span>
                  </label>
                ))}
              </RadioGroup>
            )}
          />
        </FieldSet>

        <FieldSet>
          <FieldLegend className="font-display! text-2xl! font-extrabold">Cupom</FieldLegend>
          <Field data-invalid={cupomErro ? true : undefined}>
            <div className="flex gap-2">
              <label htmlFor="cupom" className="sr-only">Cupom de desconto</label>
              <Input
                id="cupom"
                autoComplete="off"
                spellCheck={false}
                placeholder="Código do cupom…"
                value={cupomTexto}
                onChange={(e) => setCupomTexto(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    aplicarCupom();
                  }
                }}
                aria-invalid={!!cupomErro}
                aria-describedby="cupom-msg"
                className="h-11 flex-1 rounded-full bg-papel px-4"
              />
              <Button type="button" variant="outline" size="lg" onClick={aplicarCupom}>Aplicar</Button>
            </div>
            <div id="cupom-msg" aria-live="polite">
              {cupomErro ? <FieldError>{cupomErro}</FieldError> : null}
              {cupom ? <p className="text-sm font-medium text-sucesso">Cupom {cupom} aplicado: {CUPONS[cupom].descricao}.</p> : null}
            </div>
          </Field>
        </FieldSet>

        <FieldSet>
          <FieldLegend className="font-display! text-2xl! font-extrabold">Pagamento</FieldLegend>
          <Controller
            control={control}
            name="pagamento"
            render={({ field }) => (
              <RadioGroup value={field.value} onValueChange={field.onChange} className="gap-2" aria-label="Forma de pagamento">
                {regras.meiosPagamento.includes("pix") ? <label className={opcao}>
                  <RadioGroupItem value="pix" />
                  <span className="flex-1">
                    <span className="block font-semibold">Pix</span>
                    <span className="text-sm font-medium text-sucesso">{Math.round(regras.descontoPix * 100)}% de desconto · conclua em até {regras.expiracaoPixHoras} h</span>
                  </span>
                  <span className="font-semibold tabular-nums">{formatarPreco(disponiveis.reduce((n, p) => n + p.precoPix, 0))}</span>
                </label> : null}
                {regras.meiosPagamento.includes("cartao") ? <label className={opcao}>
                  <RadioGroupItem value="cartao" />
                  <span className="flex-1">
                    <span className="block font-semibold">Cartão de crédito</span>
                    <span className="text-sm text-tinta-suave">Em até {maiorParcela?.quantidade ?? 1}× {maiorParcela?.taxaJuros === 0 ? "sem juros" : "com juros"}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{formatarPreco(disponiveis.reduce((n, p) => n + p.preco, 0))}</span>
                </label> : null}
                {regras.meiosPagamento.includes("boleto") ? <label className={opcao}>
                  <RadioGroupItem value="boleto" />
                  <span className="flex-1">
                    <span className="block font-semibold">Boleto</span>
                    <span className="text-sm text-tinta-suave">Vence em {regras.vencimentoBoletoDiasUteis} dias úteis</span>
                  </span>
                  <span className="font-semibold tabular-nums">{formatarPreco(disponiveis.reduce((n, p) => n + p.preco, 0))}</span>
                </label> : null}
              </RadioGroup>
            )}
          />

          {pagamento === "cartao" ? (
            <FieldGroup className="mt-4">
              <Texto id="cartaoNumero" rotulo="Número do cartão" inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" erro={errors.cartaoNumero?.message} {...register("cartaoNumero")} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Texto id="cartaoValidade" rotulo="Validade" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/AA" maxLength={5} erro={errors.cartaoValidade?.message} {...register("cartaoValidade")} />
                <Texto id="cartaoCvv" rotulo="Código de segurança" inputMode="numeric" autoComplete="cc-csc" maxLength={4} erro={errors.cartaoCvv?.message} {...register("cartaoCvv")} />
              </div>
              <Texto id="cartaoNome" rotulo="Nome no cartão" autoComplete="cc-name" erro={errors.cartaoNome?.message} {...register("cartaoNome")} />
              <Field>
                <FieldLabel htmlFor="parcelas">Parcelas</FieldLabel>
                <select id="parcelas" className="h-11 rounded-xl border border-input bg-papel px-4 text-sm" {...register("parcelas")}>
                  {opcoesParcelas.map((parcela) => (
                    <option key={parcela.quantidade} value={parcela.quantidade}>{parcela.quantidade}× de {formatarPreco(parcela.valor)} {parcela.taxaJuros === 0 ? "sem juros" : "com juros"}</option>
                  ))}
                </select>
              </Field>
              <p className="text-sm text-tinta-suave">Ambiente de demonstração: nenhum cartão é cobrado nem guardado.</p>
            </FieldGroup>
          ) : null}
        </FieldSet>

        <Button type="submit" size="lg" disabled={isSubmitting} className="h-14 text-base">
          {isSubmitting ? (
            <>
              <Spinner data-icon="inline-start" /> Finalizando…
            </>
          ) : (
            `Finalizar compra · ${formatarPreco(totaisComParcelas.total)}`
          )}
        </Button>
        <p className="text-sm text-tinta-suave">
          A peça é única e só fica reservada para você depois que o pagamento for confirmado.
        </p>
      </form>

      <aside aria-label="Resumo do pedido" className="hidden h-fit rounded-bloco border border-border bg-papel p-6 lg:sticky lg:top-6 lg:block">
        <h2 className="font-sans! text-lg font-semibold">Resumo</h2>
        <div className="mt-4"><ResumoPedido produtos={disponiveis} totais={totaisComParcelas} pagamento={pagamento} /></div>
      </aside>
    </div>
  );
}
