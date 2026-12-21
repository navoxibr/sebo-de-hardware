import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { AvaliarPedido } from "@/components/conta/avaliar-pedido";
import { CardProduto } from "@/components/produto/card-produto";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { AvaliacoesPublicas } from "@/components/vendedor/avaliacoes-publicas";
import { NotaEstrelas } from "@/components/vendedor/nota-estrelas";
import { buscarPerfilPublicoVendedor } from "@/lib/api/perfil-vendedor";
import type { PerfilPublicoVendedor, ResumoReputacao } from "@/lib/api/vendedor-publico";

function formatarMesAno(valor?: string) {
  if (!valor) return undefined;
  const data = new Date(valor);
  if (!Number.isFinite(data.getTime())) return undefined;
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(data);
}

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  return partes.slice(0, 2).map((parte) => parte[0]).join("").toLocaleUpperCase("pt-BR") || "V";
}

function textoReputacao(reputacao: ResumoReputacao) {
  if (reputacao.estado === "sem-avaliacoes") return <p className="mt-1 text-sm text-tinta-suave">Ainda sem avaliações</p>;
  if (reputacao.estado === "indisponivel") {
    if (reputacao.total !== null && reputacao.total > 0) {
      return <p className="mt-1 text-sm text-tinta-suave">{reputacao.total} avaliações · média indisponível na API</p>;
    }
    return <p className="mt-1 text-sm text-tinta-suave">Reputação ainda não disponível na API</p>;
  }
  if (reputacao.media === null || reputacao.total === null) return <p className="mt-1 text-sm text-tinta-suave">Reputação ainda não disponível</p>;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
      <NotaEstrelas nota={reputacao.media} />
      <span className="text-sm text-tinta-suave">{reputacao.total} {reputacao.total === 1 ? "avaliação" : "avaliações"}</span>
    </div>
  );
}

function ResumoPerfil({ perfil }: { perfil: PerfilPublicoVendedor }) {
  return (
    <dl aria-label="Resumo público do vendedor" className="grid divide-y divide-border border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      <div className="min-w-0 py-4 sm:px-4 sm:first:ps-0">
        <dt className="text-sm font-medium">Vendas concluídas</dt>
        <dd className="mt-1 break-words text-sm text-tinta-suave">
          {perfil.vendasConcluidas === null
            ? "Número de vendas indisponível na API"
            : `${perfil.vendasConcluidas} ${perfil.vendasConcluidas === 1 ? "venda concluída" : "vendas concluídas"}`}
        </dd>
      </div>
      <div className="min-w-0 py-4 sm:px-5">
        <dt className="text-sm font-medium">Como vendedor</dt>
        <dd>{textoReputacao(perfil.reputacaoVendedor)}</dd>
      </div>
      <div className="min-w-0 py-4 sm:px-5 sm:pe-0">
        <dt className="text-sm font-medium">Como comprador</dt>
        <dd>{textoReputacao(perfil.reputacaoComprador)}</dd>
      </div>
    </dl>
  );
}

function PerfilSuspenso() {
  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-12 md:px-6">
      <section className="max-w-2xl" aria-labelledby="perfil-indisponivel-titulo">
        <h1 id="perfil-indisponivel-titulo" className="text-h1">Perfil temporariamente indisponível</h1>
        <p className="mt-3 text-base leading-relaxed text-tinta-suave">
          Este perfil não está disponível para consulta no momento. Os anúncios e as avaliações também estão ocultos.
        </p>
        <Link href="/" className="mt-5 inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm font-medium text-petroleo underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo">
          Voltar para a loja
        </Link>
      </section>
    </div>
  );
}

export default async function PaginaPerfilVendedor(props: PageProps<"/vendedor/[apelido]">) {
  const [{ apelido }, parametros] = await Promise.all([props.params, props.searchParams]);
  const paginaPedida = Number(parametros.pagina ?? 1);
  const pagina = Number.isInteger(paginaPedida) && paginaPedida > 0 ? paginaPedida : 1;
  const perfil = await buscarPerfilPublicoVendedor(apelido, pagina);
  if (!perfil) notFound();
  if (perfil.estado === "suspenso") return <PerfilSuspenso />;

  const dataConta = formatarMesAno(perfil.membroDesde);
  const cidade = perfil.cidade
    ? [perfil.cidade, perfil.uf].filter(Boolean).join(" / ")
    : "Localização não informada";
  const aba = parametros.aba === "comprador" ? "comprador" : "vendedor";

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 md:px-6 md:py-8">
      <nav aria-label="Caminho de navegação" className="mb-6 flex items-center gap-2 text-sm text-tinta-suave">
        <Link href="/" className="rounded-sm underline-offset-4 hover:text-petroleo hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo">Início</Link>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
        <span aria-current="page" className="min-w-0 truncate text-tinta">{perfil.nome}</span>
      </nav>

      <header className="flex min-w-0 flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:gap-5">
        <Avatar size="lg" aria-hidden="true" className="size-16 bg-superficie-alt text-xl text-tinta sm:size-20">
          <AvatarFallback>{iniciais(perfil.nome)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h1 className="break-words text-h1">{perfil.nome}</h1>
          <p className="mt-1 break-all text-sm text-tinta-suave">@{perfil.identificador}</p>
          <p className="mt-1 text-sm text-tinta-suave">{cidade}</p>
          {dataConta ? (
            <p className="mt-1 text-sm text-tinta-suave">Na plataforma desde <time dateTime={perfil.membroDesde}>{dataConta}</time></p>
          ) : (
            <p className="mt-1 text-sm text-tinta-suave">Data de entrada não informada</p>
          )}
        </div>
      </header>

      <div className="mt-5">
        <ResumoPerfil perfil={perfil} />
      </div>

      <section aria-labelledby="anuncios-ativos-titulo" className="mt-9">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="anuncios-ativos-titulo" className="text-h2">Anúncios ativos</h2>
          {perfil.anuncios.length > 0 ? (
            <p className="text-sm text-tinta-suave">{perfil.anuncios.length} {perfil.anuncios.length === 1 ? "anúncio" : "anúncios"}</p>
          ) : null}
        </div>
        {perfil.anuncios.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {perfil.anuncios.map((produto, indice) => (
              <CardProduto key={produto.id} produto={produto} prioridade={indice < 4} />
            ))}
          </div>
        ) : (
          <Empty className="min-h-32 border-y border-border px-4 py-8">
            <EmptyHeader>
              <EmptyTitle>Sem anúncios ativos</EmptyTitle>
              <EmptyDescription>Este vendedor não tem anúncios disponíveis no momento.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>

      <section className="mt-10 border-t border-border pt-7">
        {perfil.pedidoElegivel ? <AvaliarPedido pedido={perfil.pedidoElegivel} /> : null}
      </section>

      <div className="mt-8 border-t border-border pt-7">
        <AvaliacoesPublicas
          handle={perfil.identificador}
          abaInicial={aba}
          vendedor={perfil.avaliacoesVendedor}
          comprador={perfil.avaliacoesComprador}
        />
      </div>
    </div>
  );
}
