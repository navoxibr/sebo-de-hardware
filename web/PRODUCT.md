# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Next.js (App Router) + TypeScript + Tailwind v4 + shadcn/ui sobre Base UI (`@base-ui/react`). Escolhido pelo cliente. Nenhum pacote `@radix-ui/*` é permitido. Dados mock locais atrás de `lib/api`, trocáveis por backend real.

## Users
Homens de 20 a 30 anos, com orçamento apertado, que querem montar ou melhorar o PC (jogos, estudo, trabalho) comprando peças usadas. Costumam pesquisar a opção usada antes de comprar nova. Medos principais: peça que não funciona, incompatibilidade com o PC deles e golpe. Fonte: PDF de identidade (CNDL/SPC Brasil: 62% pesquisam usado antes de comprar novo; motivos: economia 77%, sustentabilidade 33%, dificuldade orçamentária 28%).

## Product Purpose
E-commerce de peças de informática usadas ("Sebo de Hardware"). Ajuda o cliente a encontrar peças por menos que novas, com condição clara, testes informados pelo vendedor e compra protegida. Sucesso: compra concluída sem dúvida sobre estado, compatibilidade e preço justo.

## Positioning
Comprar usado é garimpo: cada peça é um achado único, com ficha, testes informados pelo vendedor e preço comparado com o novo. Um concorrente de peças novas não pode copiar a unidade única.

## Operating Context
Loja online brasileira (BRL, CEP, CPF, Pix, cartão com parcelas, boleto, LGPD). Cada item é unidade única: o estoque é 1 e a peça some ao ser vendida. Acesso majoritariamente mobile e desktop de jogadores.

## Capabilities and Constraints
- Fase 1 (MVP): catálogo, busca e filtros clássicos, página de produto, carrinho, checkout, pós-compra, login sem senha (e-mail + código), conta, páginas de confiança. Dados mock.
- Fase 2: assistente conversacional "Toupeira", verificador de compatibilidade, FPS estimado, drop semanal, contador de e-lixo evitado.
- Fase 3: venda sua peça (trade-in), cashback, modo escuro, monte seu PC.
- Terminologia: "garimpo", "peça única", "Ficha de garimpo", "Etiqueta de Garimpo", condição em 4 níveis (Impecável, Muito bom, Bom, Com marcas).
- Regras de Pix, juros por parcela, métodos de pagamento e prazo para contestar vêm do contrato da API; no mock, o Pix tem 10% de desconto, há opções até 12x sem juros e o prazo para contestação é de 7 dias.
- Em aberto: frete grátis, checklist de testes por categoria, escala de condição definitiva e plataforma de backend.

## Brand Commitments
Nome: Sebo de Hardware. Logo oficial exportada do Figma do cliente em `public/marca` (símbolo da toupeira + wordmark em Mozilla Headline). Cores da logo: cobre `#E47853` e petróleo `#3F5A63`; o petróleo de ação do site é `#2A5E70`. **Fonte da marca no site: Mozilla Headline** (a TMT Limkin do PDF não está disponível). **Fundo branco** e visual profissional foram pedidos pelo cliente em 17/12/2026. A toupeira aparece só como logo e favicon, sem ilustrações extras. A referência Busy Bee Honey foi descartada. Fonte: `identidade-visual.pdf` e Figma da marca.

## Evidence on Hand
- `../identidade-visual.pdf` (13 páginas) e análise em `../PLANO-DE-ACAO.md` e `../docs/analise-referencias/`.
- Referências de layout em `../ideias-layout-/`.
- Logo e toupeira oficiais em SVG já estão em `public/marca`. Ausentes, não inventar: fonte TMT Limkin, fotos reais de peças, avaliações de clientes ou números de vendas.

## Product Principles
1. Confiança antes de beleza: condição, testes informados pelo vendedor, compra protegida e comparação com o novo ficam perto do preço.
2. Peça única: nunca fingir estoque; mostrar "Vendido" e oferecer "Avise-me".
3. Honestidade com quem tem pouco dinheiro: preço à vista claro, sem urgência falsa nem pegadinha de frete.
4. Linguagem direta de quem joga e monta PC; sem jargão de vendedor.
5. Acessível por padrão: texto legível sobre as cores da marca, teclado e movimento reduzido.

## Accessibility & Inclusion
WCAG AA. O cobre `#E47853` não passa com texto branco (2,95:1): usar tinta escura sobre cobre e cobre escurecido para texto. Respeitar `prefers-reduced-motion`.
