import type { Metadata } from "next";
import { PaginaTexto } from "@/components/layout/pagina-texto";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CONDICOES, REGRAS } from "@/lib/config";

export const metadata: Metadata = { title: "Ajuda" };

const PERGUNTAS: [string, string][] = [
  ["O que significa peça única?", "Cada item é uma unidade só, com ficha e etiqueta próprias. Quando vende, sai do ar. Se quiser outra igual, use o Avise-me na página da peça."],
  ["Como vocês classificam a condição?", Object.values(CONDICOES).map((c) => `${c.nome}: ${c.descricao}`).join(" ")],
  ["Posso reservar a peça no carrinho?", "Não. Como cada peça é única, ela só fica reservada para você depois que o pagamento for confirmado."],
  ["Como funciona o desconto no Pix?", `O preço no Pix já tem ${Math.round(REGRAS.descontoPix * 100)}% de desconto. No cartão você parcela em até ${REGRAS.parcelasMax}× sem juros pelo preço cheio.`],
  ["Qual é a garantia?", `${REGRAS.garantiaDias} dias a partir do recebimento, para defeito de funcionamento.`],
  ["Posso devolver?", `Sim, em até ${REGRAS.diasParaDevolver} dias corridos depois de receber, por ser compra pela internet.`],
  ["Como sei se a peça serve no meu PC?", "Confira socket, formato, consumo e conectores na aba Especificações. O verificador de compatibilidade está nos nossos planos."],
  ["Como apago meus dados?", "Em Minha conta, na aba Privacidade, você baixa seus dados ou exclui a conta."],
];

export default function Ajuda() {
  return (
    <PaginaTexto titulo="Perguntas frequentes">
      <Accordion className="w-full">
        {PERGUNTAS.map(([p, r], i) => (
          <AccordionItem key={p} value={`p${i}`}>
            <AccordionTrigger className="text-left text-lg">{p}</AccordionTrigger>
            <AccordionContent className="text-base">{r}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </PaginaTexto>
  );
}
