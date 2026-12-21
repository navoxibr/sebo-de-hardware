import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConteudoProduto } from "@/components/produto/conteudo-produto";
import { api } from "@/lib/api";
import { CONDICOES } from "@/lib/config";
import { mensagensAtivas } from "@/lib/api/mensagens/servidor";

export async function generateStaticParams() {
  const { itens } = await api.listar({ porPagina: 500 });
  return itens.map((produto) => ({ slug: produto.slug }));
}

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const produto = await api.buscarPorSlug(slug);
  if (!produto) return { title: "Peça não encontrada" };
  return {
    title: `${produto.marca} ${produto.modelo}`,
    description: `${produto.marca} ${produto.modelo} usada, condição ${CONDICOES[produto.condicao].nome.toLowerCase()}, com testes informados pelo vendedor quando disponíveis.`,
  };
}

export default async function Produto({ params }: PageProps<"/p/[slug]">) {
  const { slug } = await params;
  const produto = await api.buscarPorSlug(slug);
  if (!produto) notFound();
  const [relacionados, regras] = await Promise.all([api.relacionados(produto, 4), api.regras()]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${produto.marca} ${produto.modelo}`,
    brand: { "@type": "Brand", name: produto.marca },
    itemCondition: "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      priceCurrency: "BRL",
      price: (produto.precoPix / 100).toFixed(2),
      availability: produto.status === "disponivel" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ConteudoProduto produto={produto} relacionados={relacionados} prazoContestacaoDias={regras.prazoContestacaoDias} mensagensAtivas={mensagensAtivas()} />
    </>
  );
}
