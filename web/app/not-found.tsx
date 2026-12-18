import Link from "next/link";
import { Header } from "@/components/layout/header";
import { NavInferior } from "@/components/layout/nav-inferior";
import { Rodape } from "@/components/layout/rodape";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="conteudo" className="mx-auto flex w-full max-w-loja flex-1 flex-col items-start gap-6 px-4 py-16 pb-32 md:px-6 md:py-24 md:pb-24">
        <h1 className="text-h1">Página não encontrada.</h1>
        <p className="max-w-[56ch] text-lg">
          O endereço pode ter mudado ou a peça já foi vendida. Busque pelo nome ou volte para ver o que chegou.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/busca?ordenar=recentes" className={buttonVariants({ size: "lg" })}>
            Ver o que chegou
          </Link>
          <Link href="/categorias" className={buttonVariants({ size: "lg", variant: "outline" })}>
            Ver categorias
          </Link>
        </div>
      </main>
      <Rodape />
      <NavInferior />
    </>
  );
}
