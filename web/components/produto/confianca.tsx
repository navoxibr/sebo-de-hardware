import { Badge } from "@/components/ui/badge";
import type { SeloAnuncio } from "@/lib/types";

export function Confianca({ selo }: { selo?: SeloAnuncio }) {
  const nivel = selo === "declarado" ? "Declarado" : selo === "documentado" ? "Documentado" : null;
  const descricao = selo === "declarado"
    ? "Informações declaradas pelo vendedor."
    : selo === "documentado"
      ? "O vendedor informa que anexou documentação. Isso não é um laudo técnico."
      : "Nível de comprovação não informado.";

  return (
    <div className="mt-3 flex items-start gap-2.5 rounded-lg bg-papel p-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold">Comprovação do anúncio</p>
          {nivel ? <Badge variant="outline">{nivel}</Badge> : null}
        </div>
        <p className="mt-1 text-sm text-tinta-suave">{descricao}</p>
      </div>
    </div>
  );
}
