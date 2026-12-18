import { Suspense } from "react";
import { BarraFlutuante } from "@/components/layout/barra-flutuante";
import { MiniCarrinho } from "@/components/carrinho/mini-carrinho";
import { Header } from "@/components/layout/header";
import { NavInferior } from "@/components/layout/nav-inferior";
import { Rodape } from "@/components/layout/rodape";

export default function LojaLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Header />
      <main id="conteudo" className="flex-1 pb-32 md:pb-0">
        {children}
      </main>
      <Rodape />
      <MiniCarrinho />
      <Suspense fallback={null}>
        <BarraFlutuante />
      </Suspense>
      <NavInferior />
    </>
  );
}
