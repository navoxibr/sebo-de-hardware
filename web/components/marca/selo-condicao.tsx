import { CONDICOES } from "@/lib/config";
import type { Condicao } from "@/lib/types";
import { cn } from "@/lib/utils";

const NIVEL: Record<Condicao, number> = {
  impecavel: 4,
  "muito-bom": 3,
  bom: 2,
  "com-marcas": 1,
};

const COR_PONTO: Record<Condicao, string> = {
  impecavel: "text-sucesso",
  "muito-bom": "text-petroleo",
  bom: "text-tinta-suave",
  "com-marcas": "text-cobre-texto",
};

/** Condição da peça: texto + 4 pontos de nível. Nunca só cor. */
export function SeloCondicao({
  condicao,
  className,
}: {
  condicao: Condicao;
  className?: string;
}) {
  const nivel = NIVEL[condicao];
  const { nome, descricao } = CONDICOES[condicao];
  return (
    <span
      title={descricao}
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-md border border-border bg-papel px-2 text-xs font-medium whitespace-nowrap text-foreground",
        className,
      )}
    >
      {nome}
      <span aria-hidden className={cn("flex gap-0.5", COR_PONTO[condicao])}>
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn(
              "size-1.5 rounded-full bg-current",
              i > nivel && "opacity-30",
            )}
          />
        ))}
      </span>
      <span className="sr-only">, nível {nivel} de 4</span>
    </span>
  );
}
