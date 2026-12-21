import type { Metadata } from "next";
import { PaginaTexto } from "@/components/layout/pagina-texto";
import { LogoImagem } from "@/components/marca/logo";

export const metadata: Metadata = { title: "Sobre" };

export default function Sobre() {
  return (
    <PaginaTexto titulo="Sobre o Sebo de Hardware">
      <LogoImagem className="h-16 self-start" />
      <p>
        O Sebo de Hardware vende peças de informática usadas para quem tem o orçamento apertado e não quer abrir mão de um PC bom. A gente acredita que achar uma peça boa por menos é um garimpo: exige procurar, cavar e enxergar valor onde muita gente não vê.
      </p>
      <p>
        Por isso nosso símbolo é a toupeira. Ela cava, explora e encontra. Cada anúncio reúne a condição da unidade, uma ficha e os testes informados pelo vendedor, para você decidir com clareza.
      </p>
      <p>
        Dar uma segunda vida a uma peça também evita lixo eletrônico. Gastar menos e desperdiçar menos andam juntos.
      </p>
    </PaginaTexto>
  );
}
