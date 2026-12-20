import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Acesso não disponível" };

export default function SemPermissaoPage() {
  return (
    <section aria-labelledby="titulo-sem-permissao" className="max-w-prose">
      <h1 id="titulo-sem-permissao" className="font-heading text-h1">Acesso não disponível</h1>
      <p className="mt-3 text-tinta-suave">Seu papel na equipe não permite abrir esta área. Volte ao painel para ver as opções disponíveis.</p>
      <Button render={<Link href="/admin" />} variant="outline" className="mt-5">Voltar ao painel</Button>
    </section>
  );
}
