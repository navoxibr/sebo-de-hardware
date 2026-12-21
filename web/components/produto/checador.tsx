"use client";

import { useState } from "react";
import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { avaliarCompatibilidadeGpu, type EstadoCompatibilidade } from "@/lib/compatibilidade";
import type { ConectorAlimentacaoGpu, RequisitosCompatibilidadeGpu } from "@/lib/types";

const CONECTORES: ConectorAlimentacaoGpu[] = ["6 pinos", "8 pinos", "2× 8 pinos", "12VHPWR", "12V-2x6"];

const ESTADOS: Record<EstadoCompatibilidade, { nome: string; classe: string; icone: typeof CircleCheck }> = {
  compativel: { nome: "Compatível", classe: "bg-sucesso-fundo text-sucesso", icone: CircleCheck },
  atencao: { nome: "Confira os dados", classe: "bg-creme text-cobre-texto", icone: CircleAlert },
  incompativel: { nome: "Não compatível", classe: "bg-destructive text-white", icone: CircleX },
};

function numeroDoCampo(valor: string): number | null {
  if (!valor.trim()) return null;
  const numero = Number(valor);
  return Number.isSafeInteger(numero) && numero >= 0 ? numero : null;
}

function Status({ estado, nome, motivo }: { estado: EstadoCompatibilidade; nome: string; motivo: string }) {
  const detalhe = ESTADOS[estado];
  const Icone = detalhe.icone;
  return (
    <li className="flex gap-3 rounded-lg border border-border p-3">
      <Icone aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${estado === "compativel" ? "text-sucesso" : estado === "incompativel" ? "text-destructive" : "text-cobre-texto"}`} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="font-semibold">{nome}</p>
          <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${detalhe.classe}`}>{detalhe.nome}</span>
        </div>
        <p className="mt-1 text-sm text-tinta-suave tabular-nums">{motivo}</p>
      </div>
    </li>
  );
}

export function Checador({
  requisitos,
  demonstracao = false,
}: {
  requisitos?: RequisitosCompatibilidadeGpu | null;
  demonstracao?: boolean;
}) {
  const [potencia, setPotencia] = useState<number | null>(null);
  const [conectores, setConectores] = useState<ConectorAlimentacaoGpu[] | null>(null);
  const [espaco, setEspaco] = useState<number | null>(null);
  const resultado = avaliarCompatibilidadeGpu(requisitos, {
    potenciaFonteW: potencia,
    conectoresDisponiveis: conectores,
    espacoGabineteMm: espaco,
  });
  const geral = ESTADOS[resultado.estado];
  const IconeGeral = geral.icone;

  function alternarConector(conector: ConectorAlimentacaoGpu, ativo: boolean) {
    setConectores((atuais) => {
      const lista = atuais ?? [];
      return ativo
        ? [...new Set([...lista, conector])]
        : lista.filter((item) => item !== conector);
    });
  }

  return (
    <section aria-labelledby="checador-titulo" className="max-w-3xl">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="checador-titulo" className="text-lg font-semibold">Confira sua fonte e seu gabinete</h2>
        <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-semibold ${geral.classe}`}>
          <IconeGeral aria-hidden="true" className="size-4" />
          {geral.nome}
        </span>
      </div>
      <p className="mt-2 max-w-[65ch] text-sm text-tinta-suave">
        Informe os dados do seu PC. O resultado compara apenas os requisitos listados; confirme as medidas e especificações do seu modelo exato.
      </p>
      {demonstracao ? <p className="mt-2 text-sm font-medium text-cobre-texto">Requisitos de demonstração. Confirme os dados do modelo exato.</p> : null}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2 text-sm font-medium">
          Potência da fonte (W)
          <Input
            aria-label="Potência da fonte (W)"
            name="potenciaFonteW"
            autoComplete="off"
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            placeholder="Ex.: 550…"
            value={potencia ?? ""}
            onChange={(evento) => setPotencia(numeroDoCampo(evento.currentTarget.value))}
          />
        </label>

        <label className="flex flex-col gap-2 text-sm font-medium">
          Espaço no gabinete (mm)
          <Input
            aria-label="Espaço no gabinete (mm)"
            name="espacoGabineteMm"
            autoComplete="off"
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            placeholder="Ex.: 260…"
            value={espaco ?? ""}
            onChange={(evento) => setEspaco(numeroDoCampo(evento.currentTarget.value))}
          />
        </label>
      </div>

      <fieldset className="mt-4">
        <legend className="text-sm font-medium">Conectores disponíveis na fonte</legend>
        <p className="mt-1 text-sm text-tinta-suave">Marque os tipos que sua fonte tem. Se ainda não conferiu, deixe sem marcar.</p>
        <div className="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-2">
          {CONECTORES.map((conector) => (
            <label key={conector} className="flex min-h-11 items-center gap-3 text-sm">
              <Checkbox
                checked={conectores?.includes(conector) ?? false}
                onCheckedChange={(valor) => alternarConector(conector, valor === true)}
              />
              {conector}
            </label>
          ))}
        </div>
        <label className="mt-2 flex min-h-11 items-center gap-3 text-sm">
          <Checkbox
            checked={conectores !== null && conectores.length === 0}
            onCheckedChange={(valor) => setConectores(valor === true ? [] : null)}
          />
          Não tenho nenhum desses conectores
        </label>
      </fieldset>

      <ul aria-live="polite" aria-atomic="false" className="mt-5 flex flex-col gap-2">
        {resultado.itens.map((item) => (
          <Status key={item.id} estado={item.estado} nome={item.titulo} motivo={item.motivo} />
        ))}
      </ul>
      <p className="mt-3 text-xs text-tinta-suave">O resultado é uma conferência inicial. Ele não substitui a verificação das especificações oficiais.</p>
    </section>
  );
}
