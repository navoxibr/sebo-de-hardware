import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Listagem, ListagemSkeleton } from "@/components/busca/listagem";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { CATEGORIAS } from "@/lib/config";
import type { ParamsBrutos } from "@/lib/filtros";

export function generateStaticParams() {
  return CATEGORIAS.map((c) => ({ categoria: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/c/[categoria]">): Promise<Metadata> {
  const { categoria } = await params;
  const c = CATEGORIAS.find((x) => x.slug === categoria);
  return { title: c?.nome ?? "Categoria" };
}

export default async function Categoria({ params, searchParams }: PageProps<"/c/[categoria]">) {
  const { categoria } = await params;
  const c = CATEGORIAS.find((x) => x.slug === categoria);
  if (!c) notFound();

  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-6 px-4 py-6 md:px-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink render={<Link href="/" />}>Início</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{c.nome}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <h1 className="text-h1">{c.nome}</h1>

      <Suspense fallback={<ListagemSkeleton />}>
        <Listagem caminho={`/c/${c.slug}`} categoria={c.slug} searchParams={searchParams as Promise<ParamsBrutos>} />
      </Suspense>
    </div>
  );
}
