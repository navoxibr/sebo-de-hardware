---
name: Sebo de Hardware
description: Balcão técnico. Loja de hardware usado, limpa e confiável: fundo branco, foto da peça em primeiro lugar, petróleo como cor de ação e cobre só como acento de marca.
colors:
  branco: "#FFFFFF"
  superficie-alt: "#F5F6F6"
  tinta: "#17252A"
  tinta-suave: "#56666C"
  borda: "#E3E7E8"
  borda-campo: "#8A979C"
  petroleo: "#2A5E70"
  petroleo-fundo: "#214B5A"
  marca-tinta: "#3F5A63"
  cobre: "#E47853"
  cobre-texto: "#A0441F"
  sucesso: "#2F6B3A"
  sucesso-fundo: "#DDEBD8"
  destrutivo: "#B8402F"
  creme: "#F5E8E2"
typography:
  display:
    fontFamily: "Mozilla Headline, Inter, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 600
    lineHeight: 1.05
  h1:
    fontFamily: "Mozilla Headline, Inter, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 600
    lineHeight: 1.1
  h2:
    fontFamily: "Mozilla Headline, Inter, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.2
  h3:
    fontFamily: "Inter, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Inter, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  preco:
    fontFamily: "Inter, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.1
    fontFeature: "tnum"
rounded:
  campo: "6px"
  card: "10px"
  painel: "14px"
  chip: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.petroleo}"
    textColor: "{colors.branco}"
    rounded: "{rounded.campo}"
    padding: "10px 20px"
  card-produto:
    backgroundColor: "{colors.branco}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.card}"
---

# Design System: Sebo de Hardware (v2, "Balcão técnico")

## Overview

Uma loja de hardware séria: limpa, organizada e confiável. A peça e os dados dela são o centro; a marca aparece com precisão (logo oficial, cobre como acento, petróleo como cor de ação). O cliente pediu um visual profissional e com fundo branco. A versão anterior (blocos de cor, mascote, serifa de cartaz) foi descartada por parecer infantil.

**Princípios**
1. Fundo branco. Cinza claro (`superficie-alt`) só para separar áreas. O creme é uso raro.
2. A foto da peça manda. Todo card, galeria e categoria tem imagem.
3. Uma cor de ação: petróleo. O cobre nunca é cor de texto pequeno.
4. Tipografia sóbria: Mozilla Headline (a fonte da logo) nos títulos, Inter no resto.
5. Formas discretas: raios pequenos; pílula só em chips e selos.
6. Hierarquia nos selos: no card, só condição e disponibilidade.
7. Texto direto, de loja técnica. Sem mascote falando.
8. A toupeira existe só como logo oficial e favicon. Nada de ilustrações extras.

## Colors

- **Branco** `#FFFFFF`: fundo de todas as páginas, cards, campos.
- **Superfície alternativa** `#F5F6F6`: faixas de seção, painel de filtros, rodapé, fundo das fotos.
- **Tinta** `#17252A`: texto principal (15,7:1).
- **Tinta suave** `#56666C`: texto secundário (6,0:1 no branco, 5,5:1 na superfície alternativa).
- **Borda** `#E3E7E8`: divisórias e cards (decorativa). Campos usam `#8A979C` (3:1).
- **Petróleo** `#2A5E70`: botões, links de ação, seleção, foco (7,2:1 com branco).
- **Tinta da marca** `#3F5A63`: wordmark e títulos de marca.
- **Cobre** `#E47853`: acento (logo, indicador ativo, faixa fina). Branco sobre cobre falha (2,95:1): nunca texto sobre cobre cheio sem tinta escura.
- **Cobre-texto** `#A0441F`: preço promocional, "você economiza", links de marca (6,3:1).
- **Sucesso** `#2F6B3A` (6,4:1) e **destrutivo** `#B8402F` (5,5:1 com branco).
- **Creme** `#F5E8E2`: no máximo um bloco por página.

Fora de uso: mostarda, terra e tomate como fundo de seção. Ainda existem como tokens enquanto as Fases C e D do plano v2 trocam os componentes antigos.

## Prévia de verificação de identidade

`docs/previews/verificacao-identidade.png` é a referência de implementação para `/conta/verificacao`. Ela mantém o formulário de uma coluna da conta, os campos e botões existentes e usa os tokens atuais. O estado mostrado na prévia é pendente, antes do envio dos arquivos.

## Typography

| Papel | Fonte | Tamanho (desktop / mobile) |
|---|---|---|
| display (hero) | Mozilla Headline 600 | 56 / 36 px |
| h1 | Mozilla Headline 600 | 40 / 32 px |
| h2 | Mozilla Headline 600 | 28 / 24 px |
| h3, título de card | Inter 600 | 16–18 px |
| corpo | Inter 400 | 15–16 px, entrelinha 1,5 |
| preço | Inter 700, tabular | 22–28 px |

Títulos de página até 40 px. **Exceção: o hero em carrossel** usa Mozilla Headline Bold condensada (eixo de largura 75%) de 40 a 76 px, branca sobre foto escura com película de contraste. Sem caixa-alta espaçada. Números sempre tabulares.

## Layout

Container 1320 px, grade de 12 colunas. Grade de produtos com 4–5 colunas no desktop e 2 no mobile. Listagem com filtros em coluna lateral no desktop e gaveta no mobile. Espaço de seção 64–80 px no desktop. Alinhamento à esquerda por padrão.

## Elevation & Depth

Plano. Separação por borda fina e superfície alternativa. Sombra só em popover, gaveta e barra flutuante, com deslocamento vertical e desfoque suave.

## Shapes

Raio 6 px (campos, botões), 10 px (cards), 14 px (painéis). Pílula só em chips de filtro e selos.

## Components

- **Card de produto:** foto 4:3 em fundo branco, uma linha de selos (condição, peça única), marca em cima e modelo embaixo, especificações em uma linha, preço no Pix em destaque, valor da peça nova e economia.
- **Botão primário:** petróleo, texto branco, raio 6. Secundário: contorno. Pressão: `scale(0.97)`.
- **Etiqueta técnica:** tabela compacta de especificações vinda da embalagem do PDF. Sem aparência de cartaz.
- **Hero (carrossel de 5 destaques, referência: Klarna):** foto larga de borda a borda com raio 20 px, título condensado, uma ação principal branca e outra de contorno, cartão flutuante "Chegou hoje" no canto, pontos com progresso e botão de pausa. Textos e preços vêm do catálogo; troca automática a cada 7 s, pausa com mouse, foco, botão ou movimento reduzido.
- **Logo:** sempre o SVG oficial de `public/marca`. Nunca redesenhar.

## Motion

Curva `cubic-bezier(0.23, 1, 0.32, 1)`; 120 / 200 / 320 ms. Só `transform`, `opacity` e propriedades baratas. Sem animação decorativa; movimento só responde a ação do usuário. `prefers-reduced-motion` respeitado.

## Do's and Don'ts

**Faça:** fundo branco; foto em todo card; condição, informação de compra protegida e comparação com o novo perto do preço; texto técnico e direto. Identifique claramente quando os testes são informados pelo vendedor.

**Não faça:** blocos de cor saturada como fundo; mascote ou toupeira desenhada; título gigante; pílula em tudo; marquee; texto brincalhão; sombra em todo card; selo colorido repetido em cada card.

## Referência do card #53

A página de compra protegida mantém a estrutura de leitura e os tokens existentes. Esta prévia gerada serviu para orientar a hierarquia e o conteúdo, sem alterar a identidade visual:

![Prévia de referência da página de compra protegida](docs/referencias/compra-protegida.png)

## Referência do card #55

A prévia de `/vender/anunciar` orienta uma coluna, sete etapas, progresso discreto e uma ação por vez. A cor, fonte, logo, bordas e controles seguem os tokens e componentes existentes; a publicação fica desativada por configuração até a equipe confirmar o modelo de venda.

![Referência da etapa de categoria e modelo do anúncio](docs/referencias/vender-anunciar.png)

## Referência do card #54

![Prévia de referência da tela de disputa](docs/referencias/disputa-pedido.png)

A prévia parte da tela de pedidos existente e mostra a hierarquia da conta, do resumo do pedido e do formulário. Ela não altera os tokens de cor, fonte, raio ou layout definidos acima.

## Referências do card #25

![Prévia da lista Minhas vendas](docs/referencias/minhas-vendas-lista.png)

![Prévia do detalhe de uma venda](docs/referencias/minhas-vendas-detalhe.png)

As referências mantêm o cabeçalho e a navegação da conta. Na lista, cada venda é uma linha com produto, estado, próximo passo e prazo, ordenada pela postagem que vence primeiro. No detalhe, o resumo do produto vem antes da custódia; etiqueta, endereço e fotos ficam em seções abertas, com as fotos exigidas antes de marcar o envio. A ramificação “Em disputa” é uma alternativa após “Entregue”, separada de “Concluído”. Endereço e dados do comprador só aparecem depois do pagamento. Os tokens existentes continuam iguais.

## Referências do card #26

![Prévia do status da disputa no pedido](docs/referencias/disputa-status.png)

![Prévia do repasse bloqueado para o vendedor](docs/referencias/disputa-repasse-bloqueado.png)

As prévias usam somente cores, fontes e raios existentes. O status mostra as quatro etapas da disputa; no mobile, a lista quebra em duas colunas para manter rótulos legíveis. A seção do vendedor destaca bloqueio, motivo e próximo passo; o valor mostrado é o registro de demonstração do mock. Resultado e valores de uma disputa real vêm da API.

## Referência do card #58

![Prévia da fila de revisão do painel da equipe](docs/referencias/equipe-revisao-previa.png)

A prévia usa a marca e os tokens existentes, com cabeçalho interno próprio e navegação lateral no ritmo da área da conta. A fila mostra o motivo da revisão e leva a decisão para a tela do anúncio, onde a equipe informa o motivo. Os registros ilustrados são fictícios; conteúdo e decisões reais dependem dos contratos do Back.

## Referência do card #28

![Prévia ilustrativa da fila de riscos](docs/previews/admin-riscos-conceito.png)

A prévia foi gerada a partir da captura do painel do card #58. Mantém o cabeçalho interno, as cores, a tipografia e os raios existentes. Os sinais usam prioridade e explicação em texto; são indícios para revisão, nunca acusações. Os dados são fictícios.

## Referência do card #29

![Prévia da tabela de métricas do painel da equipe](docs/previews/admin-metricas-conceito.png)

A referência conserva o cabeçalho e a navegação do painel. Números e definições vêm em tabela; os valores ficam como “Sem dados” porque não existe uma base verificada para vendas e visitas. Não há gráfico sem evolução mensurável. A implementação usa os tokens atuais e não trata a imagem como dado real.
## Prévia de composição da página do modelo

![Prévia gerada para orientar a página do modelo](docs/referencias/pagina-modelo-previa.png)

Esta prévia orienta a ordem e a proporção entre ficha do modelo, preço de referência, histórico e anúncios. Os números, atributos e textos nela são fictícios e não são contrato nem dado de catálogo. A implementação usa as quatro condições do Sebo, a marca oficial e os tokens definidos neste documento; os dados do mock ficam identificados como demonstração.

## Referência do card #22

A prévia de `/conta/anuncios` mantém o cabeçalho e a navegação da conta, usa linhas abertas para listar anúncios e reserva a cor de ação para o item ativo e para o CTA. Os estados e contagens mostrados são demonstração; a tela precisa identificar essa origem e não declarar integração de propostas no modo HTTP.

![Prévia da área de anúncios do vendedor](docs/referencias/meus-anuncios.png)

## Referência do card #54

![Prévia de referência da tela de disputa](docs/referencias/disputa-pedido.png)

A prévia parte da tela de pedidos existente e mostra a hierarquia da conta, do resumo do pedido e do formulário. Ela não altera os tokens de cor, fonte, raio ou layout definidos acima.

## Referências do card #25

![Prévia da lista Minhas vendas](docs/referencias/minhas-vendas-lista.png)

![Prévia do detalhe de uma venda](docs/referencias/minhas-vendas-detalhe.png)

As referências mantêm o cabeçalho e a navegação da conta. Na lista, cada venda é uma linha com produto, estado, próximo passo e prazo, ordenada pela postagem que vence primeiro. No detalhe, o resumo do produto vem antes da custódia; etiqueta, endereço e fotos ficam em seções abertas, com as fotos exigidas antes de marcar o envio. A ramificação “Em disputa” é uma alternativa após “Entregue”, separada de “Concluído”. Endereço e dados do comprador só aparecem depois do pagamento. Os tokens existentes continuam iguais.

## Prévia do card #56 — Carteira do vendedor

![Prévia gerada para a carteira do vendedor](docs/referencias/carteira-vendedor-previa.png)

A prévia demonstra a ordem de leitura da carteira: saldo e bloqueios antes do extrato paginado, dentro da estrutura atual da conta. Os valores e linhas são fictícios e não são contrato nem dados financeiros; a implementação usa exclusivamente valores devolvidos pela API selecionada. Cadastro de chave Pix e saque ficam para o card #27.

## Prévia do card #27 — Chave Pix e saque

![Prévia de referência da carteira com chave Pix e saque](docs/referencias/carteira-vendedor-saque-previa.png)

A prévia mantém o cabeçalho e a navegação atuais. Ela sugere os quatro saldos, a chave parcialmente mascarada, uma ação de saque e a composição de cada repasse. Os valores são ilustrativos; preço, comissão, taxa Pix e líquido precisam vir da API sem cálculo ou percentual fixo no front. No celular, os saldos e a chave se reorganizam em uma coluna e a composição aparece em linhas roláveis sem rolagem horizontal da página.

## Prévia de composição da página do modelo

![Prévia gerada para orientar a página do modelo](docs/referencias/pagina-modelo-previa.png)

Esta prévia orienta a ordem e a proporção entre ficha do modelo, preço de referência, histórico e anúncios. Os números, atributos e textos nela são fictícios e não são contrato nem dado de catálogo. A implementação usa as quatro condições do Sebo, a marca oficial e os tokens definidos neste documento; os dados do mock ficam identificados como demonstração.

## Referência do card #30

Esta prévia orienta somente a hierarquia do perfil público de pessoa: cabeçalho compacto sem capa, dados pessoais estritamente públicos, reputações separadas e listagem de anúncios. A barra de navegação e os cartões finais devem continuar usando os componentes reais da loja. As imagens de hardware da prévia foram geradas e não devem ser usadas como fotos de produto.

![Prévia conceitual do perfil público do vendedor](docs/referencias/perfil-vendedor.png)

## Anúncio e checador de compatibilidade

O anúncio mantém sua composição: galeria, preço, vendedor, etiqueta da peça e abas. A ficha inclui defeitos, reparos, acessórios e nota fiscal, com “Não informado” quando o dado falta. A aba Compatibilidade só aparece em placas de vídeo; os campos ficam agrupados e cada resultado mostra ícone, estado e motivo. Verde, creme/cobre e vermelho usam tokens existentes. Capturas do anúncio: `docs/screenshots/produto-gpu-{375,768,1440}.png` e `docs/screenshots/produto-ssd-{375,768,1440}.png`. Capturas do checador aberto: `docs/screenshots/checador-gpu-{375,768,1440}.png`.

## Referência do card #22

A prévia de `/conta/anuncios` mantém o cabeçalho e a navegação da conta, usa linhas abertas para listar anúncios e reserva a cor de ação para o item ativo e para o CTA. Os estados e contagens mostrados são demonstração; a tela precisa identificar essa origem e não declarar integração de propostas no modo HTTP.

![Prévia da área de anúncios do vendedor](docs/referencias/meus-anuncios.png)
## Referência do card #23

A prévia orienta somente a composição de `/conta/mensagens`: navegação de conta existente, lista compacta de conversas, anúncio fixo no topo da conversa, aviso de proteção e mensagens em texto. As bolhas usam cinza e petróleo dos tokens atuais; a prévia não define conteúdo comercial nem estados reais. Propostas, bloqueio de contato e reserva vêm do contrato da API, e o modo mock fica identificado como demonstração.

![Prévia de composição do chat e propostas](docs/referencias/chat-propostas-previa.png)

## Prévia do card #56 — Carteira do vendedor

![Prévia gerada para a carteira do vendedor](docs/referencias/carteira-vendedor-previa.png)

A prévia demonstra a ordem de leitura da carteira: saldo e bloqueios antes do extrato paginado, dentro da estrutura atual da conta. Os valores e linhas são fictícios e não são contrato nem dados financeiros; a implementação usa exclusivamente valores devolvidos pela API selecionada. Cadastro de chave Pix e saque ficam para o card #27.

## Prévia do card #27 — Chave Pix e saque

![Prévia de referência da carteira com chave Pix e saque](docs/referencias/carteira-vendedor-saque-previa.png)

A prévia mantém o cabeçalho e a navegação atuais. Ela sugere os quatro saldos, a chave parcialmente mascarada, uma ação de saque e a composição de cada repasse. Os valores são ilustrativos; preço, comissão, taxa Pix e líquido precisam vir da API sem cálculo ou percentual fixo no front. No celular, os saldos e a chave se reorganizam em uma coluna e a composição aparece em linhas roláveis sem rolagem horizontal da página.
