"use client";

import Image from "next/image";
import Link from "next/link";
import { Pause, Play } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Preco } from "@/components/marca/preco";
import { EtiquetaGarimpo } from "@/components/marca/etiqueta-garimpo";
import type { Produto } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface SlideHero {
  titulo: string;
  texto: string;
  href: string;
  rotulo: string;
  href2?: string;
  rotulo2?: string;
  imagem: string;
  /** object-position da foto, para manter o assunto fora do texto. */
  posicao: string;
  /** "marca": banner laranja do mockup (RAM + símbolo da marca). Padrão: foto com película escura. */
  estilo?: "foto" | "marca";
}

const INTERVALO = 7000;

function useMovimentoReduzido() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(prefers-reduced-motion: reduce)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

const botaoPrimario =
  "inline-flex h-12 items-center justify-center rounded-md bg-white px-7 text-base font-semibold text-foreground transition-[transform,background-color] duration-(--dur-rapida) ease-saida hover:bg-white/90 active:scale-[0.97]";
const botaoMarca =
  "inline-flex h-12 items-center justify-center rounded-md bg-foreground px-7 text-base font-semibold text-white transition-[transform,background-color] duration-(--dur-rapida) ease-saida hover:bg-foreground/85 active:scale-[0.97]";
const botaoSecundario =
  "inline-flex h-12 items-center justify-center rounded-md border border-white/70 px-7 text-base font-semibold text-white transition-[transform,background-color] duration-(--dur-rapida) ease-saida hover:bg-white/15 active:scale-[0.97]";

/**
 * Hero em carrossel, inspirado na home da Klarna: foto grande de borda a borda,
 * título condensado enorme, uma ação clara e um cartão flutuante.
 * Passa sozinho a cada 7 s, mas pausa com mouse, foco, botão ou movimento reduzido.
 */
export function HeroCarrossel({ slides, peca }: { slides: SlideHero[]; peca: Produto }) {
  const n = slides.length;
  const [atual, setAtual] = useState(0);
  const [visitados, setVisitados] = useState<number[]>([0, 1]);
  const [pausadoPorMim, setPausadoPorMim] = useState(false);
  const [sobre, setSobre] = useState(false);
  const reduzido = useMovimentoReduzido();
  const tocando = !pausadoPorMim && !sobre && !reduzido;

  function ir(i: number) {
    setAtual(i);
    setVisitados((v) => Array.from(new Set([...v, i, (i + 1) % n])));
  }

  useEffect(() => {
    if (!tocando) return;
    const t = setTimeout(() => ir((atual + 1) % n), INTERVALO);
    return () => clearTimeout(t);
    // `ir` só depende de `n`; reiniciamos o relógio a cada troca de slide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atual, tocando, n]);

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques da loja"
      onMouseEnter={() => setSobre(true)}
      onMouseLeave={() => setSobre(false)}
      onFocusCapture={() => setSobre(true)}
      onBlurCapture={() => setSobre(false)}
      className="relative isolate min-h-[34rem] overflow-hidden rounded-[20px] bg-foreground text-white sm:min-h-[38rem] lg:min-h-[40rem]"
    >
      <div aria-live={tocando ? "off" : "polite"}>
        {slides.map((s, i) => {
          const ativo = i === atual;
          const marca = s.estilo === "marca";
          return (
            <div
              key={s.titulo}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} de ${n}`}
              inert={!ativo}
              className={cn(
                "absolute inset-0 transition-opacity duration-500 ease-saida",
                ativo ? "opacity-100" : "pointer-events-none opacity-0",
              )}
            >
              {marca ? (
                <>
                  <div aria-hidden className="absolute inset-0 bg-banner" />
                  {/* Decoração do banner do mockup: módulos de RAM e o símbolo da marca. */}
                  <div aria-hidden className="absolute inset-0 overflow-hidden">
                    <Image
                      src="/marca/toupeira.svg"
                      alt=""
                      width={206}
                      height={224}
                      unoptimized
                      className="absolute -right-10 -bottom-16 hidden h-[88%] w-auto lg:block"
                    />
                    <Image
                      src="/fotos/destaque/ram-recorte.webp"
                      alt=""
                      width={1024}
                      height={533}
                      priority={i === 0}
                      sizes="(min-width: 1024px) 560px, 80vw"
                      className="absolute top-4 -right-16 w-[78%] -rotate-[14deg] drop-shadow-[0_18px_24px_rgba(0,0,0,0.25)] sm:top-8 lg:top-[14%] lg:right-[27%] lg:w-[40%] lg:-rotate-[16deg]"
                    />
                    <Image
                      src="/fotos/destaque/ram-recorte.webp"
                      alt=""
                      width={1024}
                      height={533}
                      sizes="(min-width: 1024px) 480px, 60vw"
                      className="absolute top-24 right-4 hidden w-[60%] rotate-[10deg] drop-shadow-[0_18px_24px_rgba(0,0,0,0.25)] sm:block lg:top-[38%] lg:right-[17%] lg:w-[34%]"
                    />
                  </div>
                </>
              ) : (
                <>
                  {visitados.includes(i) ? (
                    <Image
                      src={s.imagem}
                      alt=""
                      fill
                      priority={i === 0}
                      sizes="(min-width: 1320px) 1320px, 100vw"
                      className="object-cover"
                      style={{ objectPosition: s.posicao }}
                    />
                  ) : null}
                  {/* Película escura só para garantir a leitura do texto sobre a foto. */}
                  <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,rgba(10,22,27,0.9)_0%,rgba(10,22,27,0.6)_55%,rgba(10,22,27,0.25)_100%)] lg:bg-[linear-gradient(90deg,rgba(10,22,27,0.86)_0%,rgba(10,22,27,0.6)_42%,rgba(10,22,27,0.08)_100%)]" />
                </>
              )}
              <div className="relative z-10 flex h-full min-h-[inherit] flex-col justify-end gap-5 p-6 pb-20 sm:p-10 sm:pb-24 lg:max-w-[48rem] lg:justify-center lg:p-14 lg:pb-14">
                <p
                  className={cn(
                    "font-display text-[clamp(2.5rem,6.4vw,4.75rem)] leading-[0.95] font-bold tracking-[-0.01em] text-balance",
                    marca && "uppercase",
                  )}
                  style={{ fontStretch: "75%" }}
                >
                  {s.titulo}
                </p>
                <p className={cn("max-w-[46ch] text-lg", marca ? "font-medium text-foreground" : "text-white/90")}>{s.texto}</p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link href={s.href} className={marca ? botaoMarca : botaoPrimario}>{s.rotulo}</Link>
                  {s.href2 && s.rotulo2 ? <Link href={s.href2} className={botaoSecundario}>{s.rotulo2}</Link> : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Controles: pontos com progresso e pausa */}
      <div className="absolute bottom-5 left-6 z-20 flex items-center gap-1 sm:left-10 lg:bottom-7 lg:left-14">
        <button
          type="button"
          onClick={() => setPausadoPorMim((v) => !v)}
          aria-label={pausadoPorMim ? "Retomar a troca automática" : "Pausar a troca automática"}
          className="mr-2 grid size-9 place-items-center rounded-full border border-white/50 text-white transition-colors duration-(--dur-rapida) hover:bg-white/15"
        >
          {pausadoPorMim || reduzido ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
        </button>
        {slides.map((s, i) => (
          <button
            key={s.titulo}
            type="button"
            onClick={() => ir(i)}
            aria-label={`Ir para o destaque ${i + 1} de ${n}`}
            aria-current={i === atual}
            className="grid size-11 place-items-center rounded-full"
          >
            <span className={cn("relative block h-1.5 overflow-hidden rounded-full bg-white/40 transition-[width] duration-(--dur-lenta) ease-saida", i === atual ? "w-12" : "w-1.5")}>
              {i === atual ? (
                <span
                  key={atual}
                  className={cn("absolute inset-0 origin-left rounded-full bg-white", tocando && !reduzido ? "animate-progresso" : "scale-x-100")}
                />
              ) : null}
            </span>
          </button>
        ))}
      </div>

      {/* Cartão flutuante com a peça que acabou de chegar (como o "Get the app" da Klarna) */}
      <div className={cn("absolute right-6 bottom-6 z-20 hidden w-72 rounded-[14px] bg-white p-4 text-foreground shadow-[0_12px_32px_-12px_rgb(10_22_27/0.5)] transition-opacity duration-500 ease-saida lg:block", slides[atual].estilo === "marca" && "pointer-events-none opacity-0")} aria-hidden={slides[atual].estilo === "marca"} inert={slides[atual].estilo === "marca"}>
        <p className="mb-2 text-xs font-medium text-tinta-suave">Chegou hoje</p>
        <div className="flex gap-3">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-creme-escuro">
            {peca.imagens[0] ? <Image src={peca.imagens[0]} alt="" fill sizes="64px" className="object-cover" /> : null}
          </div>
          <div className="min-w-0">
            <p className="text-xs text-tinta-suave">{peca.marca}</p>
            <p className="leading-snug font-semibold">
              <Link href={`/p/${peca.slug}`} className="hover:underline">{peca.modelo}</Link>
            </p>
          </div>
        </div>
        <EtiquetaGarimpo itens={peca.etiqueta} tamanho="linha" className="mt-2" />
        <Preco produto={peca} className="mt-2" />
      </div>
    </section>
  );
}
