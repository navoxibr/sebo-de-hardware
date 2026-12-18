import { Suspense } from "react";
import { GuardaConta } from "@/components/conta/guarda";

export default function ContaLayout({ children }: LayoutProps<"/conta">) {
  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-8 px-4 py-8 md:px-6">
      <h1 className="text-h1">Minha conta</h1>
      <Suspense fallback={<p role="status">Carregando…</p>}>
        <GuardaConta>{children}</GuardaConta>
      </Suspense>
    </div>
  );
}
