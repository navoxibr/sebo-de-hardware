import { Lock } from "lucide-react";
import { Logo } from "@/components/marca/logo";

/** Checkout sem menu nem rodapé: nada para tirar a pessoa do pagamento. */
export default function CheckoutLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 md:px-6">
          <Logo />
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Lock aria-hidden className="size-4 text-sucesso" /> Compra segura
          </p>
        </div>
      </header>
      <main id="conteudo" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 md:px-6 lg:py-12">
        {children}
      </main>
    </>
  );
}
