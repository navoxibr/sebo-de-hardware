import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleAlert, CircleCheck } from "lucide-react";
import { ComparaNovo } from "@/components/marca/compara-novo";
import { EtiquetaGarimpo } from "@/components/marca/etiqueta-garimpo";
import { SeloTestado } from "@/components/marca/selo-testado";
import { BlocoCompra } from "@/components/produto/bloco-compra";
import { CardProduto } from "@/components/produto/card-produto";
import { Checador } from "@/components/produto/checador";
import { DetalhesAnuncio } from "@/components/produto/detalhes-anuncio";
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
import { api } from "@/lib/api";
import { mensagensAtivas } from "@/lib/api/mensagens/servidor";
import { CATEGORIAS, CONDICOES } from "@/lib/config";
import { formatarData } from "@/lib/format";

export async function generateStaticParams() {
  const { itens } = await api.listar({ porPagina: 500 });
  return itens.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await api.buscarPorSlug(slug);
  if (!p) return { title: "Peça não encontrada" };
  return {
    title: `${p.marca} ${p.modelo}`,
    description: `${p.marca} ${p.modelo} usada, condição ${CONDICOES[p.condicao].nome.toLowerCase()}, com testes informados pelo vendedor quando disponíveis.`,
  };
}

function Lista({ itens }: { itens: [string, string][] }) {
  return (
    <dl className="grid max-w-3xl gap-x-10 gap-y-4 sm:grid-cols-2">
      {itens.map(([k, v]) => (
        <div key={k} className="border-b border-border pb-3">
          <dt className="text-sm text-tinta-suave">{k}</dt>
          <dd className="font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function Produto({ params, searchParams }: PageProps<"/p/[slug]">) {
  const { slug } = await params;
  const query = await searchParams;
  const ofertaId = typeof query.oferta === "string" ? query.oferta : undefined;
  const p = ofertaId ? await api.buscarOfertaPorId(slug, ofertaId) : await api.buscarPorSlug(slug);
  if (!p) notFound();
  const categoria = CATEGORIAS.find((c) => c.slug === p.categoria)!;
  const [relacionados, regras, modelo] = await Promise.all([
    api.relacionados(p, 4),
    api.regras(),
    api.buscarModeloPorSlug(p.slug),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${p.marca} ${p.modelo}`,
    brand: { "@type": "Brand", name: p.marca },
    itemCondition: "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      priceCurrency: "BRL",
      price: (p.precoPix / 100).toFixed(2),
      availability: p.status === "disponivel" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
    },
  };

  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-16 px-4 py-6 md:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink render={<Link href="/" />}>Início</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbLink render={<Link href={`/c/${categoria.slug}`} />}>{categoria.nome}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{p.modelo}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
        <Galeria categoria={p.categoria} nome={`${p.marca} ${p.modelo}`} imagens={p.imagens} />

        <div className="flex flex-col gap-5">
          <div>
            <p className="text-sm text-tinta-suave">{p.marca}</p>
            <h1 className="text-h2">{p.modelo}</h1>
            <Link className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-petroleo underline underline-offset-4" href={`/modelo/${p.slug}`}>
              Ver todas as ofertas deste modelo
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 items-center rounded-md border border-border px-2 text-xs font-medium">
              {p.status === "reservado" ? "Reservada" : p.status === "vendido" ? "Vendida" : "Peça única"}
            </span>
            <GuiaCondicao condicao={p.condicao} />
            {p.testes.length > 0 ? <SeloTestado /> : null}
          </div>
          <BlocoCompra produto={p} prazoContestacaoDias={regras.prazoContestacaoDias} referencia={modelo?.referencia} mensagensAtivas={mensagensAtivas()} />
          <VendidoPor vendedor={p.vendedor} anuncioId={p.id} selo={p.seloAnuncio} />
        </div>
      </div>

      <section aria-labelledby="etiq" className="flex flex-col gap-4">
        <h2 id="etiq" className="text-h2">A etiqueta da peça</h2>
        <EtiquetaGarimpo itens={p.etiqueta} codigo={p.codigo} tamanho="lg" className="max-w-2xl" />
        <p className="max-w-[60ch] text-sm text-tinta-suave">
          Condição {CONDICOES[p.condicao].nome.toLowerCase()}: {CONDICOES[p.condicao].descricao}
        </p>
        <ComparaNovo produto={p} />
      </section>

      <Tabs defaultValue="ficha">
        <TabsList className="h-auto w-full justify-start overflow-x-auto [scrollbar-width:none]">
          <TabsTrigger value="ficha" className="flex-none px-4">Ficha da peça</TabsTrigger>
          <TabsTrigger value="specs" className="flex-none px-4">Especificações</TabsTrigger>
          <TabsTrigger value="testes" className="flex-none px-4">Testes</TabsTrigger>
          {p.categoria === "placas-de-video" ? (
            <TabsTrigger value="compat" className="flex-none px-4">Compatibilidade</TabsTrigger>
          ) : null}
        </TabsList>
        <TabsContent value="ficha" className="pt-6">
          <p className="mb-4 max-w-[60ch] text-sm text-tinta-suave">
            Ficha informada pelo vendedor.
          </p>
          <Lista
            itens={[
              ["Referência do anúncio", p.ficha.lote],
              ["Origem", p.ficha.origem],
              ["Uso", p.ficha.usoEstimado],
              ["Anunciado em", formatarData(p.ficha.recebidoEm)],
            ]}
          />
          <DetalhesAnuncio detalhes={p.detalhesAnuncio} demonstracao={modelo?.origem === "demonstracao"} />
        </TabsContent>
        <TabsContent value="specs" className="pt-6">
          <Lista itens={Object.entries(p.especificacoes)} />
        </TabsContent>
        <TabsContent value="testes" className="pt-6">
          <div className="flex max-w-3xl flex-col gap-4">
            <p className="text-sm text-tinta-suave">Testes informados pelo vendedor.</p>
            {p.testes.length ? (
              <ul className="flex flex-col gap-3">
                {p.testes.map((t) => (
                  <li key={t.nome} className="flex gap-3 rounded-xl bg-papel p-4">
                    {t.resultado === "aprovado" ? (
                      <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-sucesso" />
                    ) : (
                      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-cobre-texto" />
                    )}
                    <div>
                      <p className="font-semibold">
                        {t.nome}
                        <span className="sr-only">: {t.resultado === "aprovado" ? "aprovado" : "atenção"}</span>
                      </p>
                      <p className="text-sm text-tinta-suave">{t.detalhe}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-tinta-suave">O vendedor ainda não informou testes para este anúncio.</p>
            )}
          </div>
        </TabsContent>
        {p.categoria === "placas-de-video" ? (
          <TabsContent value="compat" className="pt-6">
            <Checador
              requisitos={modelo?.compatibilidadeGpu ?? p.compatibilidadeGpu}
              demonstracao={modelo?.origem === "demonstracao" && !!modelo?.compatibilidadeGpu}
            />
          </TabsContent>
        ) : null}
      </Tabs>

      {relacionados.length > 0 ? (
        <section aria-labelledby="combina" className="flex flex-col gap-6">
          <h2 id="combina" className="text-h2">Combina com essa peça</h2>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {relacionados.map((r) => (
              <li key={r.id}>
                <CardProduto produto={r} className="h-full" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
