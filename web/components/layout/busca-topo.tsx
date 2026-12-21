"use client";

import { Clock, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";

const CHAVE = "sh-buscas";
const MAX_HISTORICO = 5;

function lerHistorico(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, MAX_HISTORICO) : [];
  } catch {
    return [];
  }
}

/** Busca do cabeçalho: sugestões enquanto digita e as últimas buscas ao focar vazio. */
export function BuscaTopo({ contexto = "cabecalho" }: { contexto?: "cabecalho" | "gpu" }) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [sugestoes, setSugestoes] = useState<string[]>([]);
  const [historico, setHistorico] = useState<string[]>([]);

  const curto = texto.trim().length < 2;

  useEffect(() => {
    if (curto) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/sugestoes?q=${encodeURIComponent(texto.trim())}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d: { sugestoes: string[] }) => setSugestoes(d.sugestoes))
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [texto, curto]);

  function buscar(termo: string) {
    const q = termo.trim();
    if (!q) return;
    try {
      const novo = [q, ...lerHistorico().filter((h) => h !== q)].slice(0, MAX_HISTORICO);
      localStorage.setItem(CHAVE, JSON.stringify(novo));
    } catch {
      /* sem storage: segue sem histórico */
    }
    router.push(`/busca?q=${encodeURIComponent(q)}`);
  }

  const itens = curto ? historico : sugestoes;

  return (
    <form
      role="search"
      aria-label={contexto === "gpu" ? "Busca de GPU" : "Busca do cabeçalho"}
      className="order-3 w-full md:order-none md:max-w-xl md:flex-1"
      onSubmit={(e) => {
        e.preventDefault();
        buscar(texto);
      }}
    >
      <Combobox
        items={itens}
        inputValue={texto}
        onInputValueChange={setTexto}
        filter={null}
        value={null}
        onValueChange={(v) => v && buscar(String(v))}
      >
        <ComboboxInput
          type="search"
          name="q"
          aria-label={contexto === "gpu" ? "Buscar modelo de placa de vídeo" : "Buscar peças"}
          autoComplete="off"
          spellCheck={false}
          placeholder={contexto === "gpu" ? "Ex.: RTX 4060 ou RX 6600…" : "Buscar peças, marcas ou modelos…"}
          showTrigger={false}
          onFocus={() => setHistorico(lerHistorico())}
          onKeyDown={(e) => {
            // Enter sem opção destacada busca o texto digitado (o combobox consome o Enter por padrão).
            if (e.key === "Enter" && !document.querySelector("[data-slot=combobox-item][data-highlighted]")) {
              e.preventDefault();
              buscar(texto);
            }
          }}
          className="h-11 w-full rounded-md border-input bg-papel pl-4"
        />
        <ComboboxContent>
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {curto ? <Clock aria-hidden className="size-4 text-tinta-suave" /> : <Search aria-hidden className="size-4 text-tinta-suave" />}
                {item}
              </ComboboxItem>
            )}
          </ComboboxList>
          <ComboboxEmpty>{curto ? "Digite o nome da peça. Enter para buscar." : "Sem sugestões. Enter para buscar."}</ComboboxEmpty>
        </ComboboxContent>
      </Combobox>
    </form>
  );
}
