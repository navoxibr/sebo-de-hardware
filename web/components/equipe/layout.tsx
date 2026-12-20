import Link from "next/link";
import { LogoImagem } from "@/components/marca/logo";
import { ROTULOS_PAPEL_EQUIPE, type PapelEquipe } from "@/lib/equipe/permissoes";
import { NavegacaoEquipe } from "./navegacao";
import { SairEquipe } from "./sair";

export function EquipeShell({ children, nomeEquipe, papel }: { children: React.ReactNode; nomeEquipe: string; papel: PapelEquipe }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-borda bg-papel">
        <div className="mx-auto flex min-h-16 max-w-loja items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/admin" aria-label="Painel da equipe" className="inline-flex shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-petroleo">
              <LogoImagem className="h-9" prioridade={false} />
            </Link>
            <span aria-hidden="true" className="h-8 w-px bg-borda" />
            <span className="truncate font-semibold">Painel da equipe</span>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden text-sm text-tinta-suave sm:inline">{nomeEquipe} · {ROTULOS_PAPEL_EQUIPE[papel]}</span>
            <SairEquipe />
          </div>
        </div>
      </header>
      <div className="mx-auto grid w-full max-w-loja gap-6 px-4 py-6 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-8 md:px-6 md:py-8">
        <aside className="min-w-0">
          <h2 className="mb-3 font-heading text-xl font-semibold">Equipe</h2>
          <NavegacaoEquipe papel={papel} />
        </aside>
        <main id="conteudo" className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
