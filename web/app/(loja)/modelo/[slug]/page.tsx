import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { FichaModelo } from "@/components/modelo/ficha-modelo";
import { HistoricoModelo } from "@/components/modelo/historico-modelo";
import { ListaAnuncios } from "@/components/modelo/lista-anuncios";
import { PrecosReferencia } from "@/components/modelo/precos-referencia";
import { api } from "@/lib/api";
import { CATEGORIAS } from "@/lib/config";

export async function generateStaticParams() {
  const { itens } = await api.listar({ porPagina: 500 });
  return [...new Set(itens.map((produto) => produto.slug))].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/modelo/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const modelo = await api.buscarModeloPorSlug(slug);
  if (!modelo) return { title: "Modelo não encontrado" };
  return {
    title: `${modelo.marca} ${modelo.modelo}`,
    description: `Ficha técnica, referência de preço e anúncios da ${modelo.marca} ${modelo.modelo}.`,
  };
}

export default async function PaginaModelo({ params }: PageProps<"/modelo/[slug]">) {
  const { slug } = await params;
  const modelo = await api.buscarModeloPorSlug(slug);
  if (!modelo) notFound();
  const categoria = CATEGORIAS.find((item) => item.slug === modelo.categoria)!;

  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-12 px-4 py-6 md:gap-16 md:px-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink render={<Link href="/" />}>Início</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbLink render={<Link href={`/c/${categoria.slug}`} />}>{categoria.nome}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{modelo.modelo}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <FichaModelo modelo={modelo} />
      <PrecosReferencia modelo={modelo} />
      <HistoricoModelo pontos={modelo.referencia?.historico ?? []} />
      <ListaAnuncios anuncios={modelo.ofertas} slug={modelo.slug} origem={modelo.origem} />
    </div>
  );
}
