import { Info } from "lucide-react";
import { SeloCondicao } from "@/components/marca/selo-condicao";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CONDICOES } from "@/lib/config";
import type { Condicao } from "@/lib/types";

/** Selo de condição com popover que explica os 4 níveis. */
export function GuiaCondicao({ condicao }: { condicao: Condicao }) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Entender a condição ${CONDICOES[condicao].nome}`}
        className="inline-flex items-center gap-1 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <SeloCondicao condicao={condicao} />
        <Info aria-hidden className="size-4 text-tinta-suave" />
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Como classificamos a condição" className="w-80 max-w-[calc(100vw-2rem)]">
        <p className="mb-2 text-sm font-semibold">Como classificamos a condição</p>
        <ul className="flex flex-col gap-3">
          {(Object.keys(CONDICOES) as Condicao[]).map((c) => (
            <li key={c} className="flex flex-col items-start gap-1">
              <SeloCondicao condicao={c} />
              <span className="text-sm">{CONDICOES[c].descricao}</span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
