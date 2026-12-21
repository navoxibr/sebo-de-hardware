import { Suspense } from "react";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { GuardaConta } from "@/components/conta/guarda";
import { lerTokenSessao, lerUsuarioSessao } from "@/lib/api/conta/servidor";

async function SessaoConta({ children }: { children: React.ReactNode }) {
  const token = await lerTokenSessao();
  const usuario = await lerUsuarioSessao(token);
  if (!usuario) {
    const destino = (await headers()).get("x-sebo-destino-conta") || "/conta";
    redirect(`/entrar?volta=${encodeURIComponent(destino)}`);
  }
  return <GuardaConta>{children}</GuardaConta>;
}

export default function ContaLayout({ children }: LayoutProps<"/conta">) {
  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-8 px-4 py-8 md:px-6">
      <h1 className="text-h1">Minha conta</h1>
      <Suspense fallback={<p role="status" className="min-h-[55rem] text-sm md:min-h-[47rem]">Verificando sua sessão…</p>}>
        <SessaoConta>{children}</SessaoConta>
      </Suspense>
    </div>
  );
}
