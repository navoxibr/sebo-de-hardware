import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** Logo oficial (símbolo + wordmark), exportada do Figma da marca. 555×224. */
export function LogoImagem({ className, prioridade = false }: { className?: string; prioridade?: boolean }) {
  return (
    <Image
      src="/marca/logo-sebo-de-hardware.svg"
      alt="Sebo de Hardware"
      width={555}
      height={224}
      priority={prioridade}
      unoptimized
      className={cn("h-11 w-auto", className)}
    />
  );
}

export function Logo({ className, prioridade = true }: { className?: string; prioridade?: boolean }) {
  return (
    <Link href="/" aria-label="Sebo de Hardware, página inicial" translate="no" className={cn("inline-flex", className)}>
      <LogoImagem prioridade={prioridade} />
    </Link>
  );
}
