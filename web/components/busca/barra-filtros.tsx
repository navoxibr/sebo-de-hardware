"use client";

import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { CONDICOES, ORDENACOES } from "@/lib/config";
import { formatarPreco } from "@/lib/format";
import { contarAtivos, montarQuery } from "@/lib/filtros";
import { alternarFaceta, facetaEstaAtiva } from "@/lib/gpu";
import type { Condicao, FiltrosListagem, Ordenacao, ResultadoListagem } from "@/lib/types";
import { cn } from "@/lib/utils";

type Facetas = Pick<ResultadoListagem, "total" | "marcas" | "condicoes" | "specs" | "faixaPix">;

interface Props {
  filtros: FiltrosListagem;
  facetas: Facetas;
  /** "lateral": coluna fixa de filtros (desktop). "topo": contagem, ordenação e chips (chips só no mobile). */
  parte?: "topo" | "lateral";
}

const FAIXAS_RAPIDAS = [150, 300, 600, 1000];

export function BarraFiltros({ filtros, facetas, parte = "topo" }: Props) {
  const caminho = usePathname();
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const ativos = contarAtivos(filtros);

  function aplicar(mudanca: Partial<FiltrosListagem>) {
    const q = montarQuery({ ...filtros, ...mudanca, porPagina: undefined });
    iniciar(() => router.push(q ? `${caminho}?${q}` : caminho, { scroll: false }));
  }

  function alternar<T extends string>(atual: T[] | undefined, valor: T) {
    const lista = atual ?? [];
    return lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor];
  }

  const secaoCondicao = (
    <ListaChecks
      rotulo="Condição"
      itens={facetas.condicoes.map((c) => ({
        valor: c.valor,
        nome: CONDICOES[c.valor].nome,
        quantidade: c.quantidade,
        marcado: !!filtros.condicoes?.includes(c.valor),
      }))}
      aoAlternar={(v) => aplicar({ condicoes: alternar<Condicao>(filtros.condicoes, v as Condicao) })}
    />
  );

  const secaoMarca = (
    <ListaChecks
      rotulo="Marca"
      itens={facetas.marcas.map((m) => ({
        valor: m.valor,
        nome: m.valor,
        quantidade: m.quantidade,
        marcado: !!filtros.marcas?.includes(m.valor),
      }))}
      aoAlternar={(v) => aplicar({ marcas: alternar(filtros.marcas, v) })}
    />
  );

  const secaoPreco = (
    <SecaoPreco
      key={`${filtros.precoMin}-${filtros.precoMax}`}
      filtros={filtros}
      faixa={facetas.faixaPix}
      aplicar={(min, max) => aplicar({ precoMin: min, precoMax: max })}
    />
  );

  const secoesSpec = Object.entries(facetas.specs).map(([chave, valores]) => (
    <ListaChecks
      key={chave}
      rotulo={chave}
      itens={valores.map((v) => ({
        valor: v.valor,
        nome: v.valor,
        quantidade: v.quantidade,
        marcado: facetaEstaAtiva(chave, filtros.specs?.[chave] ?? [], v.valor),
      }))}
      aoAlternar={(v) =>
        aplicar({ specs: { ...filtros.specs, [chave]: alternarFaceta(chave, filtros.specs?.[chave] ?? [], v) } })
      }
    />
  ));

  if (parte === "lateral") {
    return (
      <div className="flex flex-col gap-6" aria-busy={pendente}>
        <div className="flex items-center justify-between">
          <h2 className="font-sans! text-base font-semibold">Filtros</h2>
          {ativos > 0 ? (
            <Button variant="ghost" size="xs" onClick={() => aplicar(LIMPO)}>
              <X aria-hidden /> Limpar
            </Button>
          ) : null}
        </div>
        <label className="flex items-center gap-3 text-sm">
          <Checkbox checked={!!filtros.apenasDisponiveis} onCheckedChange={(v) => aplicar({ apenasDisponiveis: !!v })} />
          Só peças disponíveis
        </label>
        {secaoCondicao}
        {secaoPreco}
        {secaoMarca}
        {secoesSpec}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3" aria-busy={pendente}>
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm tabular-nums" role="status" aria-live="polite">
          {facetas.total} {facetas.total === 1 ? "peça" : "peças"}
        </p>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-tinta-suave">Ordenar por</span>
          <span className="relative">
            <select
              value={filtros.ordenar ?? "destaque"}
              onChange={(e) => aplicar({ ordenar: e.target.value as Ordenacao })}
              className="h-10 appearance-none rounded-full border border-input bg-papel pr-9 pl-4 text-sm font-semibold text-foreground"
            >
              {ORDENACOES.map(([v, nome]) => (
                <option key={v} value={v}>
                  {nome}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
          </span>
        </label>
      </div>

      <ul className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:hidden">
        <li className="shrink-0">
          <Sheet>
            <SheetTrigger render={<Button size="sm" />}>
              <SlidersHorizontal aria-hidden />
              Todos os filtros
              {ativos > 0 ? (
                <span className="ml-0.5 grid size-5 place-items-center rounded-full bg-papel text-xs font-bold text-primary">
                  {ativos}
                </span>
              ) : null}
            </SheetTrigger>
            <SheetContent className="w-full overflow-y-auto sm:max-w-md">
              <SheetHeader>
                <SheetTitle className="font-display text-2xl font-extrabold">Filtros</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-6 px-4 pb-4">
                <label className="flex items-center gap-3">
                  <Checkbox
                    checked={!!filtros.apenasDisponiveis}
                    onCheckedChange={(v) => aplicar({ apenasDisponiveis: !!v })}
                  />
                  Só peças disponíveis
                </label>
                {secaoCondicao}
                {secaoPreco}
                {secaoMarca}
                {secoesSpec}
              </div>
              <SheetFooter className="sticky bottom-0 border-t border-border bg-background">
                <SheetClose render={<Button size="lg" />}>
                  Ver {facetas.total} {facetas.total === 1 ? "peça" : "peças"}
                </SheetClose>
                {ativos > 0 ? (
                  <Button variant="ghost" onClick={() => aplicar(LIMPO)}>
                    Limpar filtros
                  </Button>
                ) : null}
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </li>
        <li className="shrink-0">
          <ChipPopover rotulo="Condição" ativo={!!filtros.condicoes?.length}>{secaoCondicao}</ChipPopover>
        </li>
        <li className="shrink-0">
          <ChipPopover rotulo="Preço" ativo={filtros.precoMin !== undefined || filtros.precoMax !== undefined}>
            {secaoPreco}
          </ChipPopover>
        </li>
        <li className="shrink-0">
          <ChipPopover rotulo="Marca" ativo={!!filtros.marcas?.length}>{secaoMarca}</ChipPopover>
        </li>
        <li className="shrink-0">
          <Button
            variant={filtros.apenasDisponiveis ? "default" : "outline"}
            size="sm"
            aria-pressed={!!filtros.apenasDisponiveis}
            onClick={() => aplicar({ apenasDisponiveis: !filtros.apenasDisponiveis })}
          >
            Só disponíveis
          </Button>
        </li>
        {ativos > 0 ? (
          <li className="shrink-0">
            <Button variant="ghost" size="sm" onClick={() => aplicar(LIMPO)}>
              <X aria-hidden /> Limpar filtros
            </Button>
          </li>
        ) : null}
      </ul>
    </div>
  );
}

const LIMPO: Partial<FiltrosListagem> = {
  condicoes: [],
  marcas: [],
  precoMin: undefined,
  precoMax: undefined,
  apenasDisponiveis: false,
  specs: undefined,
};

function ChipPopover({ rotulo, ativo, children }: { rotulo: string; ativo: boolean; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant={ativo ? "default" : "outline"} size="sm" />}
      >
        {rotulo}
        <ChevronDown aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={`Filtro: ${rotulo}`} className="w-72 max-w-[calc(100vw-2rem)]">
        {children}
      </PopoverContent>
    </Popover>
  );
}

function ListaChecks({
  rotulo,
  itens,
  aoAlternar,
}: {
  rotulo: string;
  itens: { valor: string; nome: string; quantidade: number; marcado: boolean }[];
  aoAlternar: (valor: string) => void;
}) {
  if (itens.length === 0) return null;
  return (
    <fieldset className="flex flex-col">
      <legend className="mb-1 text-sm font-semibold">{rotulo}</legend>
      <div className={cn("flex flex-col", itens.length > 8 && "max-h-60 overflow-y-auto pr-1")}>
        {itens.map((i) => (
          <label key={i.valor} className="flex items-center gap-3 py-2 text-sm">
            <Checkbox checked={i.marcado} onCheckedChange={() => aoAlternar(i.valor)} />
            <span>{i.nome}</span>
            <span className="ml-auto tabular-nums text-tinta-suave">{i.quantidade}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function SecaoPreco({
  filtros,
  faixa,
  aplicar,
}: {
  filtros: FiltrosListagem;
  faixa: Facetas["faixaPix"];
  aplicar: (min: number | undefined, max: number | undefined) => void;
}) {
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const num = (v: FormDataEntryValue | null) => (v && String(v) !== "" ? Math.round(Number(v) * 100) : undefined);
        aplicar(num(d.get("de")), num(d.get("ate")));
      }}
    >
      <p className="text-sm font-semibold">Preço no Pix</p>
      <div className="flex items-center gap-2">
        <label className="flex-1">
          <span className="sr-only">Preço mínimo em reais</span>
          <input
            name="de"
            type="number"
            inputMode="numeric"
            min={0}
            autoComplete="off"
            placeholder="De R$"
            defaultValue={filtros.precoMin !== undefined ? filtros.precoMin / 100 : ""}
            className="h-10 w-full rounded-full border border-input bg-papel px-4 text-sm"
          />
        </label>
        <span aria-hidden>–</span>
        <label className="flex-1">
          <span className="sr-only">Preço máximo em reais</span>
          <input
            name="ate"
            type="number"
            inputMode="numeric"
            min={0}
            autoComplete="off"
            placeholder="Até R$"
            defaultValue={filtros.precoMax !== undefined ? filtros.precoMax / 100 : ""}
            className="h-10 w-full rounded-full border border-input bg-papel px-4 text-sm"
          />
        </label>
      </div>
      {faixa ? (
        <p className="text-xs text-tinta-suave tabular-nums">
          Nesta lista: de {formatarPreco(faixa.min)} a {formatarPreco(faixa.max)}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {FAIXAS_RAPIDAS.map((f) => (
          <Button key={f} type="button" variant="outline" size="xs" onClick={() => aplicar(undefined, f * 100)}>
            Até {formatarPreco(f * 100)}
          </Button>
        ))}
      </div>
      <Button type="submit" size="sm">Aplicar preço</Button>
    </form>
  );
}
