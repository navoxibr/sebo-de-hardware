import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function SeloTestado({ className }: { className?: string }) {
  return (
    <span
      aria-label="Testes informados pelo vendedor"
      title="Testes informados pelo vendedor"
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-md px-1 text-xs font-medium text-sucesso whitespace-nowrap",
        className,
      )}
    >
      <ShieldCheck aria-hidden className="size-3.5" />
      Testes do vendedor
    </span>
  );
}
