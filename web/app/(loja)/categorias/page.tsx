import type { Metadata } from "next";
import { BlocosCategorias } from "@/components/home/blocos-categorias";

export const metadata: Metadata = { title: "Categorias" };

export default function Categorias() {
  return (
    <div className="mx-auto flex w-full max-w-loja flex-col gap-8 px-4 py-8 md:px-6">
      <h1 className="text-h1">Categorias</h1>
      <BlocosCategorias />
    </div>
  );
}
