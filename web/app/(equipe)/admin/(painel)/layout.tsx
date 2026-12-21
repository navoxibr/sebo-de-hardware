import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { EquipeShell } from "@/components/equipe/layout";
import { sessaoEquipeAtual } from "@/lib/api/equipe/servidor";

async function SessaoProtegida({ children }: { children: ReactNode }) {
  await connection();
  const sessao = await sessaoEquipeAtual();
  if (!sessao) redirect("/admin/entrar");
  return <EquipeShell nomeEquipe={sessao.nome} papel={sessao.papel}>{children}</EquipeShell>;
}

export default function PainelEquipeLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<p role="status" className="mx-auto w-full max-w-loja px-4 py-8">Verificando sessão da equipe…</p>}>
      <SessaoProtegida>{children}</SessaoProtegida>
    </Suspense>
  );
}
