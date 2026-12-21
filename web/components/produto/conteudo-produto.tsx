import Link from "next/link";
import { CircleAlert, CircleCheck } from "lucide-react";
import { ComparaNovo } from "@/components/marca/compara-novo";
import { EtiquetaGarimpo } from "@/components/marca/etiqueta-garimpo";
import { Preco } from "@/components/marca/preco";
import { SeloTestado } from "@/components/marca/selo-testado";
import { BlocoCompra } from "@/components/produto/bloco-compra";
import { CardProduto } from "@/components/produto/card-produto";
import { VendidoPor } from "@/components/produto/vendido-por";
import { Galeria } from "@/components/produto/galeria";
import { GuiaCondicao } from "@/components/produto/guia-condicao";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CATEGORIAS, CONDICOES } from "@/lib/config";
import { formatarData } from "@/lib/format";
import type { Produto } from "@/lib/types";

function Lista({ itens }: { itens: [string, string][] }) {
  return (
    <dl className="grid max-w-3xl gap-x-10 gap-y-4 sm:grid-cols-2">
      {itens.map(([chave, valor]) => (
        <div key={chave} className="min-w-0 border-b border-border pb-3">
          <dt className="text-sm text-tinta-suave">{chave}</dt>
          <dd className="break-words font-semibold">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ConteudoProduto({
  produto,
  prazoContestacaoDias,
  relacionados = [],
  previsualizacao = false,
  mensagensAtivas = false,
}: {
  produto: Produto;
  prazoContestacaoDias: number;
  relacionados?: Produto[];
  previsualizacao?: boolean;
  mensagensAtivas?: boolean;
}) {
  const categoria = CATEGORIAS.find((item) => item.slug === produto.categoria)!;
  const nome = `${produto.marca} ${produto.modelo}`.trim();

  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-16 px-4 py-6 md:px-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink render={<Link href="/" />}>Início</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbLink render={<Link href={`/c/${categoria.slug}`} />}>{categoria.nome}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{previsualizacao ? "Prévia do anúncio" : produto.modelo}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {previsualizacao ? <p className="sr-only" role="status">Prévia do anúncio. As ações de compra e denúncia estão desativadas.</p> : null}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
        <Galeria categoria={produto.categoria} nome={nome} imagens={produto.imagens} imagensAlt={produto.imagensAlt} fotosIlustrativas={produto.fotosIlustrativas} />

        <div className="flex min-w-0 flex-col gap-5">
          <div>
            <p className="text-sm text-tinta-suave">{produto.marca || "Marca a informar"}</p>
            <h1 className="text-h2 text-pretty">{produto.modelo || "Modelo da peça"}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 items-center rounded-md border border-border px-2 text-xs font-medium">
              {previsualizacao ? "Prévia" : produto.status === "reservado" ? "Reservada" : produto.status === "vendido" ? "Vendida" : "Peça única"}
            </span>
            <GuiaCondicao condicao={produto.condicao} />
            {produto.testes.length > 0 ? <SeloTestado /> : null}
          </div>
          {previsualizacao ? (
            <div className="flex flex-col gap-2" aria-label="Preço informado no rascunho">
              <Preco produto={produto} tamanho="lg" />
              <ComparaNovo produto={produto} />
              <p className="text-sm text-tinta-suave">Valores de prévia; o preço final depende das regras da plataforma.</p>
            </div>
          ) : <BlocoCompra produto={produto} prazoContestacaoDias={prazoContestacaoDias} mensagensAtivas={mensagensAtivas} />}
          <VendidoPor vendedor={produto.vendedor} anuncioId={produto.id} selo={produto.seloAnuncio} previsualizacao={previsualizacao} />
        </div>
      </div>

      <section aria-labelledby="etiq" className="flex flex-col gap-4">
        <h2 id="etiq" className="text-h2">A etiqueta da peça</h2>
        <EtiquetaGarimpo itens={produto.etiqueta} codigo={produto.codigo} tamanho="lg" className="max-w-2xl" />
        <p className="max-w-[60ch] text-sm text-tinta-suave">
          Condição {CONDICOES[produto.condicao].nome.toLowerCase()}: {CONDICOES[produto.condicao].descricao}
        </p>
        <ComparaNovo produto={produto} />
      </section>

      <Tabs defaultValue="ficha">
        <TabsList className="h-auto w-full justify-start overflow-x-auto [scrollbar-width:none]">
          <TabsTrigger value="ficha" className="flex-none px-4">Ficha da peça</TabsTrigger>
          <TabsTrigger value="specs" className="flex-none px-4">Especificações</TabsTrigger>
          <TabsTrigger value="testes" className="flex-none px-4">Testes</TabsTrigger>
          <TabsTrigger value="compat" className="flex-none px-4">Compatibilidade</TabsTrigger>
        </TabsList>
        <TabsContent value="ficha" className="pt-6">
          <p className="mb-4 max-w-[60ch] text-sm text-tinta-suave">Ficha informada pelo vendedor.</p>
          <Lista itens={[
            ["Referência do anúncio", produto.ficha.lote],
            ["Origem", produto.ficha.origem],
            ["Uso", produto.ficha.usoEstimado],
            ["Anunciado em", formatarData(produto.ficha.recebidoEm)],
          ]} />
        </TabsContent>
        <TabsContent value="specs" className="pt-6">
          <Lista itens={Object.entries(produto.especificacoes)} />
        </TabsContent>
        <TabsContent value="testes" className="pt-6">
          <div className="flex max-w-3xl flex-col gap-4">
            <p className="text-sm text-tinta-suave">Testes informados pelo vendedor.</p>
            {produto.testes.length ? (
              <ul className="flex flex-col gap-3">
                {produto.testes.map((teste) => (
                  <li key={teste.nome} className="flex gap-3 rounded-xl bg-papel p-4">
                    {teste.resultado === "aprovado" ? <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-sucesso" /> : <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-cobre-texto" />}
                    <div className="min-w-0">
                      <p className="break-words font-semibold">{teste.nome}<span className="sr-only">: {teste.resultado === "aprovado" ? "aprovado" : "atenção"}</span></p>
                      <p className="break-words text-sm text-tinta-suave">{teste.detalhe}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-tinta-suave">O vendedor ainda não informou testes para este anúncio.</p>}
          </div>
          {produto.detalhesAnuncio ? (
            <dl className="mt-6 grid max-w-3xl gap-3 rounded-xl border border-border p-4 sm:grid-cols-2">
              {produto.detalhesAnuncio.defeitos ? <div className="min-w-0"><dt className="text-sm text-tinta-suave">Defeitos declarados</dt><dd className="mt-1 break-words whitespace-pre-wrap">{Array.isArray(produto.detalhesAnuncio.defeitos) ? produto.detalhesAnuncio.defeitos.join(", ") : produto.detalhesAnuncio.defeitos}</dd></div> : null}
              {produto.detalhesAnuncio.reparos ? <div className="min-w-0"><dt className="text-sm text-tinta-suave">Reparos declarados</dt><dd className="mt-1 break-words whitespace-pre-wrap">{Array.isArray(produto.detalhesAnuncio.reparos) ? produto.detalhesAnuncio.reparos.join(", ") : produto.detalhesAnuncio.reparos}</dd></div> : null}
              {typeof produto.detalhesAnuncio.usadaEmMineracao === "boolean" ? <div><dt className="text-sm text-tinta-suave">Uso em mineração</dt><dd className="mt-1">{produto.detalhesAnuncio.usadaEmMineracao ? "Sim" : "Não"}</dd></div> : null}
              {typeof produto.detalhesAnuncio.temNotaFiscal === "boolean" ? <div><dt className="text-sm text-tinta-suave">Nota fiscal</dt><dd className="mt-1">{produto.detalhesAnuncio.temNotaFiscal ? "Incluída" : "Não informada"}</dd></div> : null}
              {typeof produto.detalhesAnuncio.temCaixa === "boolean" ? <div><dt className="text-sm text-tinta-suave">Caixa</dt><dd className="mt-1">{produto.detalhesAnuncio.temCaixa ? "Incluída" : "Não incluída"}</dd></div> : null}
              {produto.detalhesAnuncio.acessorios?.length ? <div><dt className="text-sm text-tinta-suave">Acessórios</dt><dd className="mt-1">{produto.detalhesAnuncio.acessorios.join(", ")}</dd></div> : null}
            </dl>
          ) : null}
        </TabsContent>
        <TabsContent value="compat" className="pt-6">
          <p className="max-w-[60ch]">O verificador “vai funcionar no meu PC?” chega na próxima fase. Por enquanto, confira socket, fonte mínima e conectores na aba Especificações.</p>
        </TabsContent>
      </Tabs>

      {!previsualizacao && relacionados.length > 0 ? (
        <section aria-labelledby="combina" className="flex flex-col gap-6">
          <h2 id="combina" className="text-h2">Combina com essa peça</h2>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {relacionados.map((item) => <li key={item.id}><CardProduto produto={item} className="h-full" /></li>)}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
