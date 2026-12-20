import { HeroCarrossel, type SlideHero } from "./hero-carrossel";
import { api } from "@/lib/api";
import { formatarPreco } from "@/lib/format";
import { FOTOS_DESTAQUE } from "@/lib/fotos";
import type { CategoriaSlug } from "@/lib/types";

/** Menor preço Pix disponível da categoria (dado real do catálogo, nunca inventado). */
async function aPartirDe(categoria: CategoriaSlug) {
  const { itens } = await api.listar({ categoria, apenasDisponiveis: true, ordenar: "menor-preco", porPagina: 1 });
  return itens[0] ? formatarPreco(itens[0].precoPix) : null;
}

export async function Hero() {
  const [peca, gpu, cpu, ram, ssd] = await Promise.all([
    api.listar({ categoria: "placas-de-video", apenasDisponiveis: true, ordenar: "maior-economia", porPagina: 1 }).then((r) => r.itens[0]),
    aPartirDe("placas-de-video"),
    aPartirDe("processadores"),
    aPartirDe("memorias"),
    aPartirDe("armazenamento"),
  ]);

  const slides: SlideHero[] = [
    {
      // Banner do mockup do PDF de identidade, adaptado ao padrão do carrossel.
      titulo: "Depois de tanto garimpar",
      texto: "Você encontrou o lugar perfeito para economizar com equipamentos.",
      href: "/busca?ordenar=recentes",
      rotulo: "Saiba mais",
      imagem: FOTOS_DESTAQUE[0],
      posicao: "50% 50%",
      estilo: "marca",
    },
    {
      titulo: "Peças de PC usadas com testes informados pelo vendedor.",
      texto: "Placas de vídeo, processadores, memórias e mais, por bem menos que novas.",
      href: "/busca?ordenar=recentes",
      rotulo: "Ver o que chegou",
      href2: "/como-testamos",
      rotulo2: "Sobre os testes",
      imagem: FOTOS_DESTAQUE[0],
      posicao: "60% 50%",
    },
    {
      titulo: gpu ? `Placas de vídeo a partir de ${gpu} no Pix` : "Placas de vídeo usadas",
      texto: "Da GT 1030 à RTX, veja a condição, a ficha e os testes informados em cada anúncio.",
      href: "/c/placas-de-video",
      rotulo: "Ver placas de vídeo",
      imagem: FOTOS_DESTAQUE[1],
      posicao: "75% 50%",
    },
    {
      titulo: cpu ? `Processadores para renovar o PC, a partir de ${cpu}` : "Processadores para renovar o PC",
      texto: "Ryzen e Intel com a ficha de origem, uso estimado e testes informados pelo vendedor.",
      href: "/c/processadores",
      rotulo: "Ver processadores",
      imagem: FOTOS_DESTAQUE[2],
      posicao: "70% 50%",
    },
    {
      titulo: "Memória e SSD: o upgrade mais barato",
      texto: `Memórias RAM${ram ? ` a partir de ${ram}` : ""} e SSDs${ssd ? ` a partir de ${ssd}` : ""}, preço no Pix.`,
      href: "/c/memorias",
      rotulo: "Ver memórias",
      href2: "/c/armazenamento",
      rotulo2: "Ver SSDs",
      imagem: FOTOS_DESTAQUE[3],
      posicao: "80% 50%",
    },
    {
      titulo: "Cada peça vem com ficha e testes registrados",
      texto: "Veja os testes informados pelo vendedor, o estado e a origem antes de comprar.",
      href: "/como-testamos",
      rotulo: "Sobre os testes",
      imagem: FOTOS_DESTAQUE[4],
      posicao: "50% 50%",
    },
  ];

  return <HeroCarrossel slides={slides} peca={peca} />;
}
