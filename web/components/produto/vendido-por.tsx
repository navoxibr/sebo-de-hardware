import Link from "next/link";
import { MapPin } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Confianca } from "@/components/produto/confianca";
import { Denunciar } from "@/components/produto/denunciar";
import type { SeloAnuncio, VendedorProduto } from "@/lib/types";

function iniciais(nome: string) {
  return nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toLocaleUpperCase("pt-BR");
}

function tempoDeConta(criadoEm?: string) {
  if (!criadoEm) return "Tempo de conta indisponível";
  const criado = new Date(criadoEm);
  if (Number.isNaN(criado.getTime())) return "Tempo de conta indisponível";
  const data = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(criado);
  return `na plataforma desde ${data}`;
}

export function VendidoPor({ vendedor, anuncioId, selo, previsualizacao = false }: { vendedor?: VendedorProduto; anuncioId: string; selo?: SeloAnuncio; previsualizacao?: boolean }) {
  const nome = vendedor?.apelido?.trim() || vendedor?.nome?.trim() || "Vendedor não informado";
  const local = [vendedor?.cidade, vendedor?.uf].filter(Boolean).join(" / ");

  return (
    <section data-slot="vendedor" aria-labelledby="vendedor-titulo" className="rounded-xl border border-border p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="vendedor-titulo" className="text-base font-semibold">{previsualizacao ? "Perfil do vendedor" : "Vendido por"}</h2>
        {selo ? <Badge variant="outline">{selo === "declarado" ? "Declarado" : "Documentado"}</Badge> : null}
        <h2 id="vendedor-titulo" className="text-base font-semibold">Vendido por</h2>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <Avatar aria-hidden="true" className="size-10">
          <AvatarFallback>{iniciais(nome) || "?"}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-semibold">{nome}</p>
          {vendedor?.identificador ? <p className="truncate text-sm text-tinta-suave">@{vendedor.identificador.replace(/^@/, "")}</p> : null}
        </div>
      </div>

      <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-tinta-suave">
        <div className="flex items-center gap-1.5">
          <MapPin aria-hidden="true" className="size-4 shrink-0" />
          <dt className="sr-only">Cidade do vendedor</dt>
          <dd>{local || "Cidade não informada"}</dd>
        </div>
        <div>
          <dt className="sr-only">Tempo de conta</dt>
          <dd>{tempoDeConta(vendedor?.criadoEm)}</dd>
        </div>
      </dl>

      {!previsualizacao ? <div className="mt-2 flex justify-end"><Denunciar anuncioId={anuncioId} nomeAnuncio={nome} /></div> : null}
      <Confianca selo={selo} />
      {vendedor?.identificador ? <Link className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-petroleo underline underline-offset-4" href={`/vendedor/${encodeURIComponent(vendedor.identificador.replace(/^@/, ""))}?aba=vendedor#avaliacoes`}>Ver perfil e avaliações</Link> : null}
      {!previsualizacao ? <div className="mt-2 flex justify-end"><Denunciar anuncioId={anuncioId} nomeAnuncio={nome} /></div> : null}
      <Confianca selo={selo} />

      {vendedor?.identificador ? (
        <Link
          className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-petroleo underline underline-offset-4"
          href={`/vendedor/${encodeURIComponent(vendedor.identificador.replace(/^@/, ""))}?aba=vendedor#avaliacoes`}
        >
          Ver perfil e avaliações
        </Link>
      ) : null}

      <div className="mt-2 flex justify-end">
        <Denunciar anuncioId={anuncioId} nomeAnuncio={nome} />
      </div>
    </section>
  );
}
