import type { Metadata } from "next";
import { PaginaTexto } from "@/components/layout/pagina-texto";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { api } from "@/lib/api";
import { CONDICOES } from "@/lib/config";

export const metadata: Metadata = { title: "Ajuda" };

function perguntas(regras: Awaited<ReturnType<typeof api.regras>>): [string, string][] {
  const ultimaParcela = regras.parcelas.at(-1);
  const textoJuros = ultimaParcela?.taxaJuros === 0 ? "sem juros" : "com juros conforme as condições da loja";
  return [
  ["O que significa peça única?", "Cada item é uma unidade só, com ficha e etiqueta próprias. Quando vende, sai do ar. Se quiser outra igual, use o Avise-me na página da peça."],
  ["Como vocês classificam a condição?", Object.values(CONDICOES).map((c) => `${c.nome}: ${c.descricao}`).join(" ")],
  ["Posso reservar a peça no carrinho?", "Não. Como cada peça é única, ela só fica reservada para você depois que o pagamento for confirmado."],
  ...(regras.descontoPix > 0
    ? [["Como funciona o desconto no Pix?", `O preço no Pix já tem ${Math.round(regras.descontoPix * 100)}% de desconto.`] satisfies [string, string]]
    : []),
  regras.meiosPagamento.includes("cartao")
    ? ["Como funciona o parcelamento?", `No cartão, há opções de até ${ultimaParcela?.quantidade ?? 1}×, ${textoJuros}. Confira as opções disponíveis na página do produto.`]
    : ["Quais são as formas de pagamento?", "O pagamento é por Pix, à vista."],
  ["Como funciona a compra protegida?", `O pagamento fica retido até você confirmar o recebimento. Se houver um problema, você pode abrir uma disputa dentro de ${regras.prazoContestacaoDias} dias após a entrega. O acompanhamento continua pelo e-mail do ticket de suporte. A disputa da plataforma não substitui direitos previstos em lei.`],
  ["Quais evidências preciso enviar em uma disputa?", "O tipo de evidência depende do motivo. Para item diferente do anúncio, envie um único vídeo contínuo da abertura da embalagem. Para defeito, envie foto ou vídeo; para item faltando ou avaria, envie fotos da embalagem e do conteúdo ou item. Para pedido não recebido, não é preciso anexar arquivo: a equipe verifica o rastreio."],
  ["Quem informa os testes da peça?", "Os testes apresentados no anúncio são informados pelo vendedor; o Sebo não executa nem valida cada teste individualmente."],
  ["Como sei se a peça serve no meu PC?", "Confira socket, formato, consumo e conectores na aba Especificações. O verificador de compatibilidade está nos nossos planos."],
  ["Como apago meus dados?", "Em Minha conta, na aba Privacidade, você baixa seus dados ou exclui a conta."],
  ];
}

export default async function Ajuda() {
  const PERGUNTAS = perguntas(await api.regras());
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
