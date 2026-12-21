import Image from "next/image";
import Link from "next/link";
import {
  Box,
  CircuitBoard,
  Cpu,
  Fan,
  HardDrive,
  Keyboard,
  MemoryStick,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { ComparaNovo } from "@/components/marca/compara-novo";
import { EtiquetaGarimpo } from "@/components/marca/etiqueta-garimpo";
import { Preco } from "@/components/marca/preco";
import { SeloCondicao } from "@/components/marca/selo-condicao";
import { Badge } from "@/components/ui/badge";
import { rotuloPosicaoReferencia } from "@/lib/gpu";
import { produtoEstaDisponivel, type CategoriaSlug, type Produto } from "@/lib/types";
import { cn } from "@/lib/utils";

export const ICONE_CATEGORIA: Record<CategoriaSlug, LucideIcon> = {
  "placas-de-video": Fan,
  processadores: Cpu,
  memorias: MemoryStick,
  armazenamento: HardDrive,
  fontes: Zap,
  "placas-mae": CircuitBoard,
  gabinetes: Box,
  perifericos: Keyboard,
};

/**
 * Card de produto. A Etiqueta de Garimpo é a estrutura; foto real entra em
 * `produto.imagens` quando o cliente enviar (hoje: ícone da categoria).
 */
export function CardProduto({
  produto,
  className,
  titulo: Titulo = "h3",
  prioridade = false,
  interativo = true,
}: {
  produto: Produto;
  className?: string;
  /** Nível do título: h2 quando a página não tem h2 antes dos cards. */
  titulo?: "h2" | "h3";
  /** Foto acima da dobra: carrega primeiro (melhora o LCP). */
  prioridade?: boolean;
  /** Em prévias de rascunho, o cartão informa sem navegar para um anúncio que ainda não existe. */
  interativo?: boolean;
}) {
  const Icone = ICONE_CATEGORIA[produto.categoria];
  const indisponivel = !produtoEstaDisponivel(produto.status);
  const reservado = produto.status === "reservado";
  const posicaoReferencia = rotuloPosicaoReferencia(produto.precoPix, produto.faixaReferencia);
  return (
    <article
      className={cn(
        "group/card relative flex flex-col overflow-hidden rounded-[10px] border border-border bg-papel transition-colors duration-(--dur-base) ease-saida hover:border-petroleo/50",
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-creme-escuro">
        {produto.imagens[0] ? (
          <Image
            src={produto.imagens[0]}
            fill
            priority={prioridade}
            unoptimized={produto.imagens[0]?.startsWith("blob:") ?? false}
            sizes="(min-width: 1024px) 22vw, 46vw"
            alt={produto.imagensAlt?.[0] || `${produto.marca} ${produto.modelo}`}
            className={cn("object-cover", indisponivel && "opacity-50 grayscale")}
          />
        ) : (
          <Icone aria-hidden strokeWidth={1.25} className="absolute inset-0 m-auto size-16 text-petroleo/70" />
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {indisponivel ? (
            <span className="inline-flex h-6 items-center rounded-md bg-foreground px-2 text-xs font-medium text-background">
              {reservado ? "Reservado" : "Vendido"}
            </span>
          ) : (
            <span className="inline-flex h-6 items-center rounded-md bg-papel/95 px-2 text-xs font-medium">
              Peça única
            </span>
          )}
          {produto.seloAnuncio ? (
            <Badge variant="outline" className="h-6 rounded-md bg-papel/95">
              {produto.seloAnuncio === "declarado" ? "Declarado" : "Documentado"}
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-3">
        <SeloCondicao condicao={produto.condicao} className="self-start" />

        <div className="min-w-0">
          <p className="text-xs text-tinta-suave">{produto.marca}</p>
          <Titulo className="text-base leading-snug font-semibold">
            {interativo ? (
              <Link
                href={`/p/${produto.slug}`}
                className="line-clamp-2 outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-petroleo"
              >
                {produto.modelo}
              </Link>
            ) : <span className="line-clamp-2">{produto.modelo}</span>}
          </Titulo>
        </div>

        <EtiquetaGarimpo itens={produto.etiqueta} tamanho="linha" />

        <div className="mt-auto flex flex-col gap-1.5">
          <Preco produto={produto} />
          {posicaoReferencia ? <p className="text-xs text-tinta-suave">{posicaoReferencia}</p> : null}
          <ComparaNovo produto={produto} />
        </div>
      </div>
    </article>
  );
}
