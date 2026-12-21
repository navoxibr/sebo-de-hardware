"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Texto } from "@/components/ui/campo-texto";
import { CampoCartao } from "./campo-cartao";
import { ResumoPedido } from "./resumo-pedido";
import { removerCarrinhoCliente } from "@/lib/carrinho-cliente";
import { useLoja } from "@/lib/carrinho";
import type { CarrinhoSnapshot, CotacaoCheckout, FormaPagamento, Pedido } from "@/lib/api/checkout/contrato";
import type { Regras } from "@/lib/api/regras";
import { formatarCep, formatarCpf, formatarPreco } from "@/lib/format";
import { esquemaCheckout, type DadosCheckout } from "@/lib/validacao";

const estiloOpcao = "flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-papel p-4 has-data-checked:border-2 has-data-checked:border-petroleo";

export function Formulario({ regras, modo = "carrinho", demonstracao = true }: {
  regras: Regras;
  modo?: "carrinho" | "direto";
  demonstracao?: boolean;
}) {
  const router = useRouter();
  const compraDireta = modo === "direto";
  const itens = useLoja((s) => s.produtosCarrinho);
  const slugs = useLoja((s) => s.itens);
  const carrinhoCarregado = useLoja((s) => s.carrinhoCarregado);
  const limparCarrinho = useLoja((s) => s.limparCarrinhoLocal);
  const [fretes, setFretes] = useState<Record<string, string>>({});
  const [cepCotado, setCepCotado] = useState("");
  const [cupomTexto, setCupomTexto] = useState("");
  const [cupomAplicado, setCupomAplicado] = useState("");
  const [cupomErro, setCupomErro] = useState<string | null>(null);
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [cotacaoEstado, setCotacaoEstado] = useState<{ chave: string; dados: CotacaoCheckout } | null>(null);
  const [cotando, setCotando] = useState(false);
  const [tokenPagamento, setTokenPagamento] = useState<string | null>(null);
  const [revisaoCarrinho, setRevisaoCarrinho] = useState(0);
  const [carrinhoDireto, setCarrinhoDireto] = useState<CarrinhoSnapshot | null>(null);
  const [carregandoDireto, setCarregandoDireto] = useState(compraDireta);
  const [erroDireto, setErroDireto] = useState<string | null>(null);
  const sequenciaCotacao = useRef(0);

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
      pagamento: regras.meiosPagamento.includes("pix") ? "pix" : "boleto",
      parcelas: "1",
      uf: "",
      complemento: "",
    },
  });

  const pagamento = useWatch({ control, name: "pagamento" }) as FormaPagamento;
  const parcelas = useWatch({ control, name: "parcelas" });
  const itensDaCompra = compraDireta ? carrinhoDireto?.itens ?? [] : itens;
  const slugsDaCompra = compraDireta ? carrinhoDireto?.itens.map((produto) => produto.slug) ?? [] : slugs;
  const carrinhoPronto = compraDireta ? !carregandoDireto : carrinhoCarregado;
  const fretesChave = JSON.stringify(fretes);
  const chaveCotacao = useMemo(
    () => JSON.stringify([cepCotado, pagamento, cupomAplicado, fretesChave, revisaoCarrinho]),
    [cepCotado, pagamento, cupomAplicado, fretesChave, revisaoCarrinho],
  );
  const cotacao = cotacaoEstado?.dados ?? null;
  const cotacaoAtual = cotacaoEstado?.chave === chaveCotacao;
  const meiosDisponiveis = cotacaoAtual ? cotacao?.meiosDisponiveis ?? [] : regras.meiosPagamento;

  useEffect(() => {
    if (!compraDireta) return;
    const controller = new AbortController();
    void fetch("/api/checkout/compra-direta", { headers: { accept: "application/json" }, signal: controller.signal })
      .then(async (resposta) => {
        const dados = await resposta.json() as CarrinhoSnapshot & { erro?: string };
        if (!resposta.ok) throw new Error(dados.erro ?? "Esta compra direta não está mais disponível.");
        setCarrinhoDireto(dados);
        setErroDireto(null);
      })
      .catch((erro: unknown) => {
        if (erro instanceof DOMException && erro.name === "AbortError") return;
        setErroDireto(erro instanceof Error ? erro.message : "Esta compra direta não está mais disponível.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setCarregandoDireto(false);
      });
    return () => controller.abort();
  }, [compraDireta]);

  useEffect(() => {
    const sequencia = ++sequenciaCotacao.current;
    if (!cepCotado) return;
    const fretesSelecionados = JSON.parse(fretesChave) as Record<string, string>;
    void fetch("/api/checkout/cotacao", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ cep: cepCotado, pagamento, cupom: cupomAplicado || undefined, fretes: fretesSelecionados, modo }),
    }).then(async (resposta) => {
      const dados = await resposta.json() as CotacaoCheckout & { erro?: string; codigo?: string };
      if (sequencia !== sequenciaCotacao.current) return;
      if (!resposta.ok) {
        if (dados.codigo === "cupom-invalido") setCupomErro(dados.erro ?? "Esse cupom não existe ou já venceu. Confira o código.");
        else setErroGeral(dados.erro ?? "Não foi possível atualizar o total. Tente novamente.");
        return;
      }
      if (compraDireta && dados.indisponiveis.length) {
        setErroDireto("Esta peça ficou indisponível. Seu carrinho original continua intacto; volte ao anúncio para ver outras opções.");
        return;
      }
      const fretesAutomaticos = dados.grupos.flatMap((grupo) =>
        !grupo.selecionada && grupo.opcoes.length === 1 && !fretesSelecionados[grupo.id]
          ? [[grupo.id, grupo.opcoes[0].id] as const]
          : [],
      );
      if (fretesAutomaticos.length) {
        setCotando(true);
        setFretes((atual) => ({ ...atual, ...Object.fromEntries(fretesAutomaticos) }));
        return;
      }
      setCupomErro(null);
      const grupos = dados.grupos.map((grupo) => {
        const idSelecao = grupo.selecionada ?? fretesSelecionados[grupo.id] ?? (grupo.opcoes.length === 1 ? grupo.opcoes[0].id : undefined);
        return idSelecao && grupo.opcoes.some((opcao) => opcao.id === idSelecao) ? { ...grupo, selecionada: idSelecao } : grupo;
      });
      const dadosAtualizados = { ...dados, grupos };
      setCotacaoEstado({ chave: chaveCotacao, dados: dadosAtualizados });
      if (dados.meiosDisponiveis.length && !dados.meiosDisponiveis.includes(pagamento)) {
        const proximaForma = dados.meiosDisponiveis.includes("pix") ? "pix" : dados.meiosDisponiveis[0];
        setValue("pagamento", proximaForma, { shouldDirty: false, shouldValidate: true });
      }
    }).catch(() => {
      if (sequencia === sequenciaCotacao.current) setErroGeral("Não foi possível consultar a loja agora. Confira a conexão e tente novamente.");
    }).finally(() => {
      if (sequencia === sequenciaCotacao.current) setCotando(false);
    });
    return () => {
      sequenciaCotacao.current += 1;
    };
  }, [cepCotado, pagamento, cupomAplicado, fretesChave, chaveCotacao, modo, compraDireta, setValue]);

  async function buscarCep(valor: string) {
    const digitos = valor.replace(/\D/g, "");
    if (digitos.length !== 8) {
      setCepCotado("");
      setCotando(false);
      return;
    }
    setCotando(true);
    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${digitos}/json/`, { cache: "no-store" });
      const endereco = await resposta.json() as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
      if (!resposta.ok || endereco.erro) {
        setCepCotado("");
        setCotando(false);
        setErroGeral("Não achamos esse CEP. Confira os números ou preencha o endereço.");
        return;
      }
      const opcoes = { shouldValidate: true } as const;
      setValue("rua", endereco.logradouro ?? "", opcoes);
      setValue("bairro", endereco.bairro ?? "", opcoes);
      setValue("cidade", endereco.localidade ?? "", opcoes);
      setValue("uf", endereco.uf ?? "", opcoes);
      setErroGeral(null);
      setCepCotado(digitos);
      setFretes({});
      setFocus("numero");
    } catch {
      setCepCotado("");
      setCotando(false);
      setErroGeral("Não deu para consultar o CEP agora. Você pode preencher o endereço à mão.");
    }
  }

  function aplicarCupom() {
    setCupomErro(null);
    setErroGeral(null);
    setCotando(Boolean(cepCotado));
    setCupomAplicado(cupomTexto.trim().toUpperCase());
  }

  async function enviar(dados: DadosCheckout) {
    setErroGeral(null);
    const atual = cotacaoEstado?.chave === chaveCotacao ? cotacaoEstado.dados : null;
    if (!atual?.pronta || atual.totais.total === null) {
      setErroGeral("Confira o frete e escolha uma opção de entrega para cada vendedor.");
      return;
    }
    try {
      const resposta = await fetch("/api/pedidos", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          "idempotency-key": atual.carrinhoId,
        },
        body: JSON.stringify({
          email: dados.email,
          nome: dados.nome,
          cpf: dados.cpf.replace(/\D/g, ""),
          endereco: {
            cep: dados.cep.replace(/\D/g, ""),
            rua: dados.rua,
            numero: dados.numero,
            complemento: dados.complemento,
            bairro: dados.bairro,
            cidade: dados.cidade,
            uf: dados.uf,
          },
          pagamento: dados.pagamento,
          cupom: atual.cupom?.codigo,
          fretes: Object.fromEntries(atual.grupos.flatMap((grupo) => grupo.selecionada ? [[grupo.id, grupo.selecionada]] : [])),
          modo,
          ...(dados.pagamento === "cartao" ? { parcela: Number(parcelas) } : {}),
          ...(dados.pagamento === "cartao" && tokenPagamento ? { tokenPagamento } : {}),
        }),
      });
      const retorno = await resposta.json() as { pedido?: Pedido; erro?: string; detalhes?: { slugs?: string[] } };
      if (!resposta.ok || !retorno.pedido) {
        if (resposta.status === 409 && retorno.detalhes?.slugs?.length) {
          const afetados = retorno.detalhes.slugs;
          if (compraDireta) {
            await fetch("/api/checkout/compra-direta", { method: "DELETE" });
            setErroDireto("Esta peça ficou indisponível durante o checkout. Seu carrinho original continua intacto; volte ao anúncio para ver outras opções.");
          } else {
            const nomes = itensDaCompra.filter((produto) => afetados.includes(produto.slug)).map((produto) => `${produto.marca} ${produto.modelo}`);
            setErroGeral(`${nomes.length ? nomes.join(", ") : "Uma peça"} ficou indisponível durante o checkout. Remova a peça e confira o total atualizado.`);
            await Promise.all(afetados.map((slug) => removerCarrinhoCliente(slug)));
            setCotando(true);
            setRevisaoCarrinho((revisao) => revisao + 1);
          }
        } else {
          setErroGeral(retorno.erro ?? "Não foi possível criar o pedido. Confira os dados e tente novamente.");
        }
        return;
      }
      if (!compraDireta) limparCarrinho();
      router.push(`/pedido/${encodeURIComponent(retorno.pedido.id)}/obrigado`);
    } catch {
      setErroGeral("A conexão caiu antes de confirmar o pedido. Tente novamente; o envio usa uma chave idempotente.");
    }
  }

  if (!carrinhoPronto) return <p role="status">{compraDireta ? "Preparando a compra direta…" : "Carregando carrinho…"}</p>;
  if (erroDireto) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">Não foi possível continuar com esta peça.</h2>
        <p>{erroDireto}</p>
        <Link href="/busca?ordenar=recentes" className={buttonVariants({ size: "lg" })}>Ver peças disponíveis</Link>
      </div>
    );
  }
  if (slugsDaCompra.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">{compraDireta ? "A compra direta expirou." : "Seu carrinho está vazio."}</h2>
        <p>{compraDireta ? "Volte ao anúncio para preparar a compra novamente." : "Escolha uma peça antes de finalizar a compra."}</p>
        <Link href="/busca?ordenar=recentes" className={buttonVariants({ size: "lg" })}>Ver o que chegou</Link>
      </div>
    );
  }
  if (itensDaCompra.length === 0) return <p role="status">Atualizando peças do carrinho…</p>;
  if (itensDaCompra.every((produto) => produto.status !== "disponivel")) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-bloco border border-border bg-papel p-8">
        <h2 className="text-h2">{compraDireta ? "Esta peça não está mais disponível." : "As peças do carrinho estão indisponíveis."}</h2>
        <p>{compraDireta ? "Volte ao anúncio para conferir outras peças." : "Confira o carrinho e remova as peças reservadas ou vendidas antes de continuar."}</p>
        <Link href={compraDireta ? "/busca?ordenar=recentes" : "/carrinho"} className={buttonVariants({ size: "lg" })}>{compraDireta ? "Ver peças disponíveis" : "Revisar carrinho"}</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
      <details className="rounded-xl border border-border bg-papel p-4 lg:hidden" aria-busy={cotando}>
        <summary className="flex cursor-pointer items-center justify-between font-semibold">
          <span>Ver resumo do pedido</span>
          <span className="tabular-nums">{cotacao?.totais.total === null || !cotacao ? "Frete pendente" : formatarPreco(cotacao.totais.total)}</span>
        </summary>
        <div className="mt-4"><ResumoPedido cotacao={cotacao} cotando={cotando} atualizada={cotacaoAtual} /></div>
      </details>

      <form onSubmit={handleSubmit(enviar)} noValidate aria-label="Finalizar compra" className="flex flex-col gap-10">
        {erroGeral ? <p role="alert" className="rounded-xl bg-destructive p-4 text-sm font-medium text-papel">{erroGeral}</p> : null}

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
                {...register("cpf", { onChange: (evento) => setValue("cpf", formatarCpf(evento.target.value), { shouldValidate: !!errors.cpf }) })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
              <Field data-invalid={errors.cep ? true : undefined}>
                <FieldLabel htmlFor="cep">CEP</FieldLabel>
                <Input
                  id="cep"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="00000-000"
                  aria-invalid={!!errors.cep}
                  aria-describedby="cep-msg"
                  className="h-11 rounded-xl bg-papel px-4"
                  {...register("cep", {
                    onChange: (evento) => {
                      const valor = formatarCep(evento.target.value);
                      setValue("cep", valor, { shouldValidate: !!errors.cep });
                      if (valor.replace(/\D/g, "").length !== 8) {
                        setCepCotado("");
                        setCotando(false);
                      } else void buscarCep(valor);
                    },
                  })}
                />
                <div id="cep-msg" aria-live="polite">{errors.cep ? <FieldError>{errors.cep.message}</FieldError> : null}</div>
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
              <Texto id="uf" rotulo="UF" autoComplete="address-level1" maxLength={2} erro={errors.uf?.message} {...register("uf", { onChange: (evento) => setValue("uf", evento.target.value.toUpperCase(), { shouldValidate: !!errors.uf }) })} />
            </div>
          </FieldGroup>

          <div className="mt-3 flex flex-col gap-3">
            <p className="text-sm font-semibold">{compraDireta ? "Envio" : "Entrega por vendedor"}</p>
            {!cepCotado ? <p className="text-sm text-tinta-suave">Informe um CEP para consultar as opções de entrega da API.</p> : null}
            {cotacaoAtual && cotacao?.grupos.map((grupo) => (
              <fieldset key={grupo.id} className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-semibold">{grupo.vendedorNome} · {grupo.slugs.length} {grupo.slugs.length === 1 ? "peça" : "peças"}</legend>
                {grupo.opcoes.length === 0 ? (
                  <p className="rounded-xl bg-creme-escuro p-3 text-sm">Não há opções de entrega para esse CEP neste vendedor. Confira o CEP ou tente outro endereço.</p>
                ) : grupo.opcoes.length === 1 ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-papel p-4">
                    <span className="flex-1">
                      <span className="block font-semibold">Envio direto</span>
                      <span className="text-sm text-tinta-suave">{grupo.opcoes[0].prazo}</span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatarPreco(grupo.opcoes[0].valor)}</span>
                  </div>
                ) : (
                  <RadioGroup
                    value={grupo.selecionada ?? ""}
                    onValueChange={(valor) => {
                      setCotando(true);
                      setErroGeral(null);
                      setFretes((atual) => ({ ...atual, [grupo.id]: valor }));
                    }}
                    className="gap-2"
                    aria-label={`Entrega de ${grupo.vendedorNome}`}
                  >
                    {grupo.opcoes.map((opcao) => (
                      <label key={opcao.id} className={estiloOpcao}>
                        <RadioGroupItem value={opcao.id} />
                        <span className="flex-1">
                          <span className="block font-semibold">{opcao.nome}</span>
                          <span className="text-sm text-tinta-suave">{opcao.prazo}</span>
                        </span>
                        <span className="font-semibold tabular-nums">{formatarPreco(opcao.valor)}</span>
                      </label>
                    ))}
                  </RadioGroup>
                )}
              </fieldset>
            ))}
          </div>
          {cotacaoAtual && cotacao && cotacao.indisponiveis.length ? (
            <div className="mt-3 rounded-xl bg-creme-escuro p-4 text-sm" role="alert">
              <p>{cotacao.indisponiveis.length} peça(s) ficaram reservada(s) ou foram vendidas. Elas não entram no total.</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-3"
                disabled={cotando}
                onClick={() => {
                  setCotando(true);
                  void Promise.all(cotacao.indisponiveis.map((produto) => removerCarrinhoCliente(produto.slug)))
                    .then(() => setRevisaoCarrinho((revisao) => revisao + 1))
                    .catch((erro: unknown) => setErroGeral(erro instanceof Error ? erro.message : "Não foi possível remover as peças."));
                }}
              >Remover indisponíveis</Button>
            </div>
          ) : null}
          {cotacao?.grupos.length && cotacao.grupos.length > 1 ? <p className="rounded-xl bg-creme-escuro p-4 text-sm">Os vendedores enviam separadamente. Ao concluir, a API cria um pedido por vendedor e reúne tudo no mesmo grupo.</p> : null}
        </FieldSet>

        {cotacao?.promocoesAtivas ? (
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
                  onChange={(evento) => setCupomTexto(evento.target.value)}
                  onKeyDown={(evento) => {
                    if (evento.key === "Enter") {
                      evento.preventDefault();
                      aplicarCupom();
                    }
                  }}
                  aria-invalid={!!cupomErro}
                  aria-describedby="cupom-msg"
                  className="h-11 flex-1 rounded-full bg-papel px-4"
                />
                <Button type="button" variant="outline" size="lg" disabled={cotando} onClick={aplicarCupom}>{cotando ? "Atualizando…" : "Aplicar"}</Button>
              </div>
              <div id="cupom-msg" aria-live="polite">
                {cupomErro ? <FieldError>{cupomErro}</FieldError> : null}
                {cotacao.cupom ? <p className="text-sm font-medium text-sucesso">Cupom {cotacao.cupom.codigo} aplicado: {cotacao.cupom.descricao}.</p> : null}
              </div>
            </Field>
          </FieldSet>
        ) : null}

        <FieldSet>
          <FieldLegend className="font-display! text-2xl! font-extrabold">Pagamento</FieldLegend>
          <Controller
            control={control}
            name="pagamento"
            render={({ field }) => (
              <RadioGroup value={field.value} onValueChange={(valor) => { setCotando(Boolean(cepCotado)); setErroGeral(null); field.onChange(valor); }} className="gap-2" aria-label="Forma de pagamento">
                {meiosDisponiveis.includes("pix") ? <label className={estiloOpcao}>
                  <RadioGroupItem value="pix" disabled={cotacaoAtual && !meiosDisponiveis.includes("pix")} />
                  <span className="flex-1"><span className="block font-semibold">Pix</span><span className="text-sm font-medium text-sucesso">{Math.round(regras.descontoPix * 100)}% de desconto · conclua em até {regras.expiracaoPixHoras} h</span></span>
                </label> : null}
                {meiosDisponiveis.includes("boleto") ? <label className={estiloOpcao}>
                  <RadioGroupItem value="boleto" disabled={cotacaoAtual && !meiosDisponiveis.includes("boleto")} />
                  <span className="flex-1"><span className="block font-semibold">Boleto</span><span className="text-sm text-tinta-suave">Vence em {regras.vencimentoBoletoDiasUteis} dias úteis</span></span>
                </label> : null}
                {meiosDisponiveis.includes("cartao") ? <label className={`${estiloOpcao} ${cotacao?.cartaoDisponivel ? "" : "cursor-not-allowed"}`}>
                  <RadioGroupItem value="cartao" disabled={!cotacaoAtual || !cotacao?.cartaoDisponivel} />
                  <span className="flex-1"><span className="block font-semibold">Cartão de crédito</span><span className="text-sm text-tinta-suave">{cotacao?.cartaoDisponivel ? "Disponível" : "Em breve"}</span></span>
                </label> : null}
              </RadioGroup>
            )}
          />
          {meiosDisponiveis.includes("cartao") && !cotacao?.cartaoDisponivel ? <p className="mt-3 text-sm text-tinta-suave">O cartão estará disponível quando houver uma integração segura. A loja não pede número nem código de segurança.</p> : null}
          {pagamento === "cartao" ? (
            <FieldGroup className="mt-4">
              <CampoCartao gatewayDisponivel={cotacaoAtual && (cotacao?.cartaoDisponivel ?? false)} tokenPagamento={tokenPagamento} aoReceberToken={setTokenPagamento} />
              <Field>
                <FieldLabel htmlFor="parcelas">Parcelas</FieldLabel>
                <select id="parcelas" className="h-11 rounded-xl border border-input bg-papel px-4 text-sm" disabled={!cotacaoAtual || !cotacao?.cartaoDisponivel} {...register("parcelas")}>
                  {cotacao?.parcelas.map((parcela) => <option key={parcela.quantidade} value={parcela.quantidade}>{parcela.quantidade}× de {formatarPreco(parcela.valor)} {parcela.taxaJuros === 0 ? "sem juros" : "com juros"}</option>)}
                </select>
              </Field>
            </FieldGroup>
          ) : null}
          {cotacaoAtual && cotacao?.cartaoDisponivel && cotacao.parcelas.length ? <p className="mt-3 text-sm text-tinta-suave">As opções de parcela são definidas pela API.</p> : null}
          {cotacaoAtual && !meiosDisponiveis.includes(pagamento) ? <p role="status" className="mt-3 text-sm text-destructive">Essa forma de pagamento não está disponível para o pedido atual.</p> : null}
          {cotacaoAtual && meiosDisponiveis.length === 0 ? <p role="status" className="mt-3 text-sm text-destructive">Nenhuma forma de pagamento está disponível para esta cotação.</p> : null}
        </FieldSet>

        <section aria-labelledby="custodia" className="flex flex-col gap-2 rounded-xl border border-border bg-papel p-4 text-sm">
          <h2 id="custodia" className="font-semibold">Compra protegida</h2>
          <p>No fluxo previsto, o valor fica retido até você confirmar o recebimento ou por até {regras.prazoContestacaoDias} dias após a entrega.</p>
          <p>Se uma disputa for aceita, os custos definidos para o caso saem do valor retido da compra.</p>
          <p className="text-tinta-suave">A custódia real ainda aguarda validação. {demonstracao ? "Este pagamento é de demonstração e nenhum valor será cobrado." : "A API ainda não confirmou esta operação."}</p>
        </section>

        <Button type="submit" size="lg" disabled={isSubmitting || cotando} className="h-14 text-base">
          {isSubmitting ? <><Spinner data-icon="inline-start" /> Confirmando pedido…</> : cotando ? <><Spinner data-icon="inline-start" /> Atualizando total…</> : cotacao?.totais.total === null || !cotacao ? "Finalizar compra · frete pendente" : `Finalizar compra · ${formatarPreco(cotacao.totais.total)}`}
        </Button>
        {!cotacaoAtual || !cotacao?.pronta || !cotacao.meiosDisponiveis.includes(pagamento) ? <p className="-mt-8 text-sm text-tinta-suave">Preencha os dados, consulte o frete e escolha uma opção para cada vendedor antes de concluir.</p> : null}
        <p className="text-sm text-tinta-suave">A peça só fica reservada quando a API confirmar o pedido e o pagamento seguir as regras da loja.</p>
      </form>

      <aside aria-label="Resumo do pedido" aria-busy={cotando} className="hidden h-fit rounded-bloco border border-border bg-papel p-6 lg:sticky lg:top-6 lg:block">
        <h2 className="font-sans! text-lg font-semibold">Resumo</h2>
        <div className="mt-4"><ResumoPedido cotacao={cotacao} cotando={cotando} atualizada={cotacaoAtual} /></div>
      </aside>
    </div>
  );
}
