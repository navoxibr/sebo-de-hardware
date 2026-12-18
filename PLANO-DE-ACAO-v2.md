# Sebo de Hardware — Plano de ação v2: plataforma profissional

> Data: 17/12/2026 · Substitui a direção visual do [v1](PLANO-DE-ACAO.md). Toda a funcionalidade construída nas Fases 1–11 continua; muda a cara.
> Pedido do cliente: a plataforma "não passa uma cara profissional, está muito infantil". Fundo branco preferido. Usar a logo real do Figma. Tirar a influência da Busy Bee Honey. Popular com imagens para parecer uma loja em funcionamento.

---

## 1. O que foi feito nesta análise

| Item | Resultado |
|---|---|
| Figma do cliente (aberto no Chrome dele) | Arquivo "Sem título" com 13 slides da proposta de identidade (mesmo conteúdo do PDF). Logo oficial exportada em SVG. |
| Logo | `web/public/marca/logo-sebo-de-hardware.svg` (símbolo + wordmark) e `web/public/marca/toupeira.svg` (só o símbolo). Texto já convertido em curvas: não depende de fonte. As configurações de exportação usadas foram removidas do Figma depois, o arquivo ficou como estava. |
| Cores da logo | Cobre `#E47853` · Branco `#FFFFFF` · Petróleo da wordmark `#3F5A63` |
| Fonte da logo | **Mozilla Headline** (Regular em "Sebo de", Bold em "Hardware"). Livre (OFL), está no Google Fonts e no `next/font/google`, com eixo de largura e peso. |
| TMT Limkin | O próprio Figma marca como **fonte ausente**: não está instalada nem licenciada. Não usar no site. |
| Busy Bee Honey | Excluída de `ideias-layout-/` (HTML + 39 MB de arquivos) e de `docs/analise-referencias/`. Seção removida do plano v1. |
| Plataforma atual | Analisada nas capturas finais de `web/docs/screenshots` (home, listagem, produto, checkout, conta). |

---

## 2. Diagnóstico: por que o site parece infantil

Ordem de impacto, do maior para o menor.

1. **A toupeira desenhada à mão.** O símbolo provisório parece um porquinho e aparece em vários lugares: hero com "buraco", faixa de avisos, 404, rodapé, "venda sua peça". Mascote espalhado é o sinal mais forte de infantil.
2. **Blocos de cor saturada por toda parte.** Hero laranja inteiro, categorias em arco-íris (petróleo, mostarda, terra, cobre, tomate), seções mostarda e terra, takeover petróleo na listagem. Vieram da Busy Bee e transformam a loja num pôster.
3. **Tipografia de cartaz.** A Fraunces (substituta da TMT Limkin) em 96 px, peso extra-negrito e entrelinha apertada: "Depois de tanto garimpar." Serifa vintage gigante soa lúdica para uma loja de hardware.
4. **Fundo creme rosado + tudo em pílula + raio de 28 px.** Botões, chips, selos e blocos todos arredondados ao máximo: visual de brinquedo.
5. **Sem fotos.** Cards e galeria com ícone de traço no lugar da peça. A loja parece maquete e não transmite que há estoque real.
6. **Excesso de selos coloridos no card.** "Peça única" mostarda + condição colorida + "Testado" verde + etiqueta + preço grande + parcelas + comparação: ruído, sem hierarquia.
7. **Copy brincalhona.** "A Toupeira compra", "Cavando…", "Essa página a Toupeira não achou", "Depois de tanto garimpar".
8. **Faixa rolando (marquee) e animação da toupeira.** Movimento decorativo, também herdado da Busy Bee.

**O que já é bom e fica:** a estrutura das páginas, os fluxos (busca, filtros na URL, carrinho, checkout, conta), a acessibilidade (axe zerado), o desempenho, a Etiqueta de especificação como ideia (vem da embalagem real do PDF) e a transparência (condição, testes, garantia, comparação com o novo).

---

## 3. Nova direção: "Balcão técnico"

Uma loja de hardware **séria, limpa e confiável**, onde a peça e os dados são o centro, e a marca aparece com precisão (logo, cobre como acento, petróleo como cor de ação). Referências de postura: a clareza do Shop (fluxos e cards limpos), o rigor de catálogo da SOTF (mega-menu, nomes em duas linhas) e a escassez honesta da Zellerfeld ("vendido", rankings por dado real). Nada de Busy Bee.

### 3.1 Princípios
1. **Fundo branco.** Cinza muito claro só para separar áreas. O creme da marca vira detalhe raro.
2. **A foto da peça manda.** Todo card, galeria e categoria com imagem real.
3. **Uma cor de ação.** Petróleo para tudo que é clicável principal. Cobre só como acento de marca: logo, preço em destaque pontual, indicadores ativos.
4. **Tipografia sóbria.** Mozilla Headline (a fonte da própria logo) para títulos em tamanhos contidos; Inter para todo o resto.
5. **Formas discretas.** Raio pequeno (6–10 px). Pílula só onde faz sentido (chips de filtro e selos).
6. **Selos com hierarquia.** No card, só condição + disponibilidade. "Testado" vira garantia da loja, explicada uma vez, não repetida em 30 cards.
7. **Texto de loja séria.** Direto, técnico, sem mascote falando.
8. **Logo é a única toupeira.** Sem ilustrações extras da toupeira; o símbolo oficial aparece no logo, no favicon e, no máximo, num selo discreto de "Garantia Sebo".

### 3.2 Tokens novos (validados para contraste)

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--background` | `#FFFFFF` | fundo de todas as páginas | — |
| `--surface-alt` | `#F5F6F6` | faixas de seção, painel de filtros, rodapé claro | — |
| `--foreground` | `#17252A` | texto principal | 15,7:1 |
| `--muted-foreground` | `#56666C` | texto secundário | 6,0:1 (5,5 no alt) |
| `--border` | `#E3E7E8` | divisórias e cards | decorativo |
| `--input` | `#8A979C` | borda de campos | 3,0:1 (mínimo de componente) |
| `--primary` | `#2A5E70` | botões, links de ação, seleção | 7,2:1 com branco |
| `--brand-ink` | `#3F5A63` | wordmark, títulos de marca | 7,4:1 |
| `--brand` | `#E47853` | acento: logo, indicador ativo, faixa fina de destaque | nunca texto |
| `--brand-text` | `#A0441F` | preço promocional, "você economiza", links de marca | 6,3:1 |
| `--success` | `#2F6B3A` | disponível, teste aprovado | 6,4:1 |
| `--destructive` | `#B8402F` | erro, remover | 5,5:1 com branco |
| `--creme` | `#F5E8E2` | uso raro: faixa institucional, bloco "como testamos" | — |

Saem: mostarda, terra e tomate como fundos de seção. Ficam só se precisarem marcar condição (e mesmo assim em versão clara, com texto escuro).

**Tipografia**
| Papel | Fonte | Tamanho |
|---|---|---|
| H1 de página | Mozilla Headline 600 | 40 / 32 px |
| H2 de seção | Mozilla Headline 600 | 28 / 24 px |
| H3 / título de card | Inter 600 | 16–18 px |
| Corpo | Inter 400 | 15–16 px, entrelinha 1,5 |
| Preço | Inter 700, números tabulares | 22–28 px |
| Specs da etiqueta | Inter 600, tabulares | 14–15 px |

Hero: no máximo 48–56 px, sem caixa-alta gigante.

**Forma e espaço:** raio 6 (campos, selos), 10 (cards), 14 (painéis); sombras só em popover e gaveta; container 1320 px; densidade maior na grade (4–5 colunas desktop, 2 mobile).

---

## 4. Página a página

### Cabeçalho
- Fundo branco, logo oficial (SVG) à esquerda, busca larga central, ações à direita.
- Faixa superior fina em `--surface-alt` com 3 garantias e ícones de traço: Pix 10% · Garantia 90 dias · Peças testadas. Sem marquee.
- Linha de categorias em texto simples com ícone pequeno (não pílulas cheias); mega-menu com **fotos** das categorias.

### Home
```
[Hero claro: foto de setup/peças à direita, título 48px + subtítulo + 2 botões, painel "Chegou hoje" com foto]
[Faixa de confiança: 4 itens com ícone (testado, garantia, Pix, envio)]
[Categorias: 8 cards com FOTO da peça, nome e quantidade]
[Chegou essa semana: carrossel de cards com foto]
[Ofertas: maiores economias reais (grade)]
[Como testamos: bloco em creme claro com 4 etapas e foto da bancada]
[Por faixa de preço: chips discretos]
[Rodapé claro em surface-alt, logo oficial, links, meios de pagamento]
```
Sai: bloco laranja, marquee, categorias coloridas, bloco terra "a Toupeira compra", ranking com setas.

### Card de produto
```
┌───────────────────────┐
│ [FOTO 4:3, fundo branco]  ♡ │
│ Muito bom · Peça única     │  ← 1 linha de selos discretos
│ Kingston                   │
│ Fury Beast 8GB DDR4        │
│ DDR4 · 8GB · 3200MHz       │  ← etiqueta compacta em 1 linha
│ R$ 149 no Pix              │
│ Nova R$ 279 · −46%         │
└───────────────────────┘
```
"Vendido": foto em cinza, preço riscado discreto, "Avise-me".

### Listagem
- Coluna de filtros fixa à esquerda no desktop (padrão de loja de hardware), gaveta no mobile.
- Título da categoria em texto (sem bloco petróleo), contagem, ordenação, chips dos filtros ativos.

### Produto
- Galeria com fotos (miniaturas + principal + zoom).
- Bloco de compra limpo: nome, condição com explicação, preço, parcelas, comparação com o novo, CTA petróleo "Adicionar ao carrinho" e secundário "Comprar agora".
- Etiqueta da peça como **tabela técnica** elegante (não cartaz).
- "Ficha da peça" e "Testes" em abas; selo "Garantia Sebo" com o símbolo oficial pequeno.

### Checkout, carrinho, conta, páginas de ajuda
- Mesma estrutura; só herdam os tokens novos (branco, raio menor, botões petróleo).
- Ajuda, garantia e como testamos com layout de documento (coluna de texto + índice lateral).

### 404 e erros
- Sem mascote: título claro, busca e links. Texto: "Página não encontrada".

---

## 5. Imagens para dar vida à loja

**Objetivo:** cada peça, categoria e seção com foto, para avaliar o site como se estivesse no ar.

**Fonte:** bancos com licença de uso livre e comercial, sem marca d'água: **Unsplash** e **Pexels** (licenças próprias, permitem uso em sites; créditos registrados mesmo quando não obrigatórios). Nada de foto de fabricante ou de outra loja (direito autoral).

**Quantidade estimada (~50 imagens):**
| Grupo | Fotos |
|---|---|
| Placas de vídeo | 6 |
| Processadores | 5 |
| Memórias RAM | 5 |
| SSD e HD | 5 |
| Fontes | 4 |
| Placas-mãe | 5 |
| Gabinetes | 5 |
| Periféricos (teclado, mouse, headset, monitor, webcam) | 6 |
| Hero, bancada de testes, setups | 6 |

**Tratamento:** baixar, recortar em 4:3 e 1:1, converter para WebP com `sharp`, salvar em `web/public/fotos/<categoria>/`, registrar autor e link em `web/public/fotos/CREDITOS.md`. No mock, cada peça recebe 3–4 fotos da sua categoria (escolha determinística), usadas com `next/image` (largura e altura fixas, `priority` só na principal).

**Aviso honesto:** são fotos ilustrativas da categoria, não da unidade à venda. No mock fica uma marca interna `ilustrativa: true`; antes do lançamento, trocar por fotos reais de cada peça. O site não pode dizer "foto real" enquanto for ilustrativa.

---

## 6. Texto (tom profissional)

| Hoje | Novo |
|---|---|
| Depois de tanto garimpar. | Peças de PC usadas, testadas e com garantia. |
| Tem peça parada? A Toupeira compra. | Venda sua peça usada (em breve). |
| Cavando… | Carregando… |
| Essa página a Toupeira não achou. | Página não encontrada. |
| Garimpe por peça | Categorias |
| Maiores economias da semana | Melhores ofertas |
| Conheça sua peça antes de comprar | Como testamos cada peça |

"Garimpo" fica como conceito de marca no Sobre e em um subtítulo pontual, não como piada em todo botão.

---

## 7. Roteiro de execução

Skills obrigatórias continuam (impeccable, frontend-design, shadcn, migrate-radix-to-base, emil-design-eng, web-design-guidelines, webapp-testing, playwright-cli, chrome-devtools, image-to-code quando houver gerador de imagem).

| Fase | Entrega | Skills |
|---|---|---|
| **A. Marca e tokens** | Logo e favicon oficiais (SVG), Mozilla Headline + Inter via `next/font`, tokens da §3.2, `DESIGN.md` reescrito ("Balcão técnico"), `PRODUCT.md` atualizado (fundo branco, sem mascote) | impeccable (document/new-work), frontend-design, shadcn |
| **B. Imagens** | ~50 fotos licenciadas em WebP, créditos, campo `imagens` do mock preenchido, `next/image` em card, galeria, categorias e hero | playwright-cli (coleta), chrome-devtools (peso/LCP) |
| **C. Componentes** | Botões (raio 6, petróleo), selos discretos, card novo, etiqueta compacta, cabeçalho branco, rodapé claro, mega-menu com fotos, filtros laterais | shadcn, emil-design-eng, migrate-radix-to-base (manter zero Radix) |
| **D. Páginas** | Home nova, listagem com filtro lateral, produto com galeria de fotos, ajustes em carrinho/checkout/conta/ajuda/404 | impeccable (critique por página), frontend-design |
| **E. Texto** | Troca de copy da §6 em todo o site | impeccable (clarify) |
| **F. Remoções** | Sai: marquee, toupeira ilustrada, animação "emergir", blocos coloridos, takeover de categoria, Fraunces, componente `Toupeira` desenhado | impeccable (distill) |
| **G. Qualidade** | axe zerado, Lighthouse ≥ 95 com fotos, testes e2e atualizados para os textos novos, screenshots 375/768/1440 e vídeo novos, `QUALIDADE.md` atualizado | web-design-guidelines, webapp-testing, playwright-cli, chrome-devtools |

Ordem: A → B → C → D/E/F juntos → G. A e B destravam tudo.

---

## 8. Critérios de aceite
- Fundo branco em todas as páginas; creme só em no máximo 1 bloco por página.
- Logo oficial em SVG no cabeçalho, rodapé e favicon; nenhuma toupeira desenhada à mão.
- Nenhum título acima de 56 px; nenhuma seção com fundo mostarda, terra ou tomate.
- Todo card e galeria com foto; LCP < 2,5 s com fotos (mobile).
- Uma cor de ação (petróleo); cobre nunca como cor de texto pequeno.
- axe: 0 violações; 65+ testes e2e passando.
- Avaliação do cliente: "parece uma loja profissional em funcionamento".

## 9. Pendências com o cliente
1. Confirmar Mozilla Headline (fonte da logo) para títulos no lugar da TMT Limkin, que não está disponível nem no Figma.
2. Fotos reais das peças antes do lançamento (as do plano são ilustrativas).
3. Regras comerciais, textos legais e canal de atendimento (iguais ao v1).
