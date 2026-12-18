import Image from "next/image";
import Link from "next/link";
import { api } from "@/lib/api";
import { CATEGORIAS } from "@/lib/config";
import { fotoDaCategoria } from "@/lib/fotos";

/** Categorias com foto e contagem de peças disponíveis. */
export async function BlocosCategorias() {
  const contagens = await Promise.all(
    CATEGORIAS.map((c) => api.listar({ categoria: c.slug, apenasDisponiveis: true, porPagina: 1 })),
  );
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {CATEGORIAS.map((c, i) => {
        const foto = fotoDaCategoria(c.slug);
        return (
          <li key={c.slug}>
            <Link
              href={`/c/${c.slug}`}
              className="group block overflow-hidden rounded-[10px] border border-border bg-papel transition-colors duration-(--dur-rapida) hover:border-petroleo/50"
            >
              <div className="relative aspect-[4/3] bg-creme-escuro">
                {foto ? (
                  <Image src={foto} alt="" fill sizes="(min-width: 768px) 24vw, 46vw" className="object-cover transition-transform duration-(--dur-lenta) ease-saida group-hover:scale-[1.03]" />
                ) : null}
              </div>
              <div className="p-3">
                <p className="font-semibold">{c.nome}</p>
                <p className="text-sm text-tinta-suave">{contagens[i].total} peças</p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
