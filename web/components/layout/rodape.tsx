import Link from "next/link";
import { LogoImagem } from "@/components/marca/logo";
import { api } from "@/lib/api";
import { EMAIL_SUPORTE } from "@/lib/config";

const COLUNAS = [
  { titulo: "Comprar", links: [["Chegou essa semana", "/busca?ordenar=recentes"], ["Ofertas", "/ofertas"], ["Placas de vídeo", "/c/placas-de-video"], ["Memórias RAM", "/c/memorias"]] },
  { titulo: "Confiança", links: [["Testes informados pelo vendedor", "/como-testamos"], ["Compra protegida", "/compra-protegida"], ["Perguntas frequentes", "/ajuda"]] },
  { titulo: "Sua conta", links: [["Meus pedidos", "/conta/pedidos"], ["Salvos", "/conta/salvos"], ["Alertas de peça", "/conta/alertas"], ["Preferências de privacidade", "/conta/privacidade"]] },
  {
    titulo: "Informações",
    links: [
      ["Termos de uso", "/termos"],
      ["Política de privacidade", "/privacidade"],
      ...(EMAIL_SUPORTE ? [["Fale com o suporte", `mailto:${EMAIL_SUPORTE}`] as const] : []),
    ],
  },
] as const;

export async function Rodape() {
  const regras = await api.regras();
  return (
    <footer className="mt-24 border-t border-border bg-creme-escuro text-foreground">
      <div className="mx-auto max-w-loja px-4 py-12 md:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="flex flex-col gap-4">
            <LogoImagem className="h-12 self-start" />
            <p className="max-w-[34ch] text-sm text-tinta-suave">
              Peças usadas com ficha e testes informados pelo vendedor. O pagamento fica protegido até você confirmar o recebimento.
            </p>
          </div>
          {COLUNAS.map((c) => (
            <nav key={c.titulo} aria-label={c.titulo}>
              <h2 className="font-sans! text-sm font-semibold">{c.titulo}</h2>
              <ul className="mt-3 flex flex-col gap-2 text-sm text-tinta-suave">
                {c.links.map(([rotulo, href]) => (
                  <li key={rotulo}>
                    <Link href={href} className="inline-flex min-h-6 items-center underline-offset-4 hover:text-foreground hover:underline">
                      {rotulo}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-10 border-t border-border pt-6 text-sm text-tinta-suave">
          Pix com {Math.round(regras.descontoPix * 100)}% de desconto e cartão em até {regras.parcelas.at(-1)?.quantidade ?? 1}×. Consulte as condições de juros no produto. Todos os preços em reais.
        </p>
      </div>
    </footer>
  );
}
