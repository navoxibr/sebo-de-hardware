# Sebo de Hardware — Plano de ação do front-end do e-commerce (v1)

> **Substituído por [PLANO-DE-ACAO-v2.md](PLANO-DE-ACAO-v2.md) em 17/12/2026.** A referência Busy Bee Honey foi removida do projeto por decisão do cliente; o que vinha dela não vale mais.

> Data: 17/12/2026 · Escopo: front-end completo (Next.js + shadcn/Base UI), dados mock no início, IA na fase 2.
> Fontes analisadas: `identidade-visual.pdf` (13 páginas) e as 5 referências em `ideias-layout-/` (147 telas do Shop/Mobbin, Zellerfeld, SOTF e Shop.com; a Busy Bee Honey foi removida depois).
> As folhas de contato usadas na análise estão em [`docs/analise-referencias/`](docs/analise-referencias/).

---

## 0. Decisões já tomadas

| Tema | Decisão |
|---|---|
| Stack | Next.js (App Router) + TypeScript + Tailwind v4 + shadcn/ui **sobre Base UI** |
| Dados | Mock local tipado atrás de uma camada `lib/api` (trocável por backend real sem mexer nos componentes) |
| Assets | Cliente tem o logo/toupeira em SVG e a licença web da TMT Limkin |
| IA | Busca conversacional "Toupeira" entra na **fase 2**; o MVP sai com busca e filtros clássicos |

---

## 1. Skills obrigatórias — onde cada uma entra

Todas as skills abaixo são **obrigatórias**. Nenhuma fase é considerada pronta sem rodar as skills marcadas para ela.

| Skill | Papel no projeto | Fases em que é obrigatória |
|---|---|---|
| **impeccable** | Dono do processo de design: `init` (PRODUCT.md), new-work (DESIGN.md e mundo visual), `shape` por página, `critique`, `audit`, `polish`, `harden`, `adapt`, `detect` | 1, 2, 3, 4–9 (critique em cada página), 10, 11 |
| **frontend-design** | Direção visual, tipografia, layout e o "teste anti-template" de cada seção | 2, 3, e revisão de cada página |
| **image-to-code** | Gerar imagens de referência por seção (hero, PDP, checkout) e implementar fiel a elas | 3 (comps) e 4–8 (implementação das seções de vitrine) |
| **shadcn** | Inicializar o projeto, aplicar tokens da marca, adicionar e compor componentes | 1, 2, 4–9 |
| **migrate-radix-to-base** | Garantir Base UI em 100% dos primitivos: qualquer componente de registry que chegar em Radix é convertido | 1 (preflight), 4–9 (sempre que adicionar componente de registry da comunidade), 10 (varredura final: zero `@radix-ui/*`) |
| **emil-design-eng** | Microinterações: press/hover, origem de popovers, drawers, toasts, transições do carrinho, motion da toupeira | 4–9 (cada componente interativo), 10 |
| **web-design-guidelines** | Revisão de acessibilidade e UX de cada arquivo de UI contra as Web Interface Guidelines | final de cada fase 4–9, e 10 |
| **webapp-testing** | Testes Playwright (Python) dos fluxos: busca → PDP → carrinho → checkout → pedido | 4–9 (testes do fluxo da fase), 11 |
| **playwright-cli** | Navegação exploratória, screenshots de verificação desktop/mobile, gravação de vídeo do fluxo | 3, 4–9 (screenshot por página), 11 |
| **chrome-devtools** | Performance (LCP, CLS, INP), rede, CSS computado, depuração | 10, 11 (e sempre que algo "parecer lento") |

**Regra de ouro por página (Definition of Done):**
`impeccable shape` → comp com `image-to-code` → build com `shadcn` (+ `migrate-radix-to-base` se preciso) → motion com `emil-design-eng` → screenshot com `playwright-cli` → `impeccable critique` → `web-design-guidelines` → teste com `webapp-testing` → `impeccable detect`.

---

## 2. O que o PDF de identidade define (fonte da verdade)

### 2.1 Problema e público
- **Pergunta do projeto:** como criar a identidade de um e-commerce de peças de informática para homens de 20–30 anos, com menor poder aquisitivo, interessados em produtos usados.
- **Dados citados (CNDL/SPC Brasil):** 62% pesquisam a possibilidade de comprar usado antes de comprar novo. Motivações: economia de gastos (77%), consumo sustentável (33%), dificuldades orçamentárias (28%).
- **Conceito:** comprar usado é **garimpo**.

### 2.2 Mapa conceitual (p. 4)
`Sebo de hardware` → **Produtos usados** (segunda mão, sustentabilidade) · **Computador** (games, Geração Z) · **Garimpo** (encontrar itens únicos e exclusivos, mapa do tesouro, cavar/procurar, mineração, toupeira).

### 2.3 Símbolo
A **toupeira**: quem cava e enxerga valor onde ninguém mais vê. Logo = toupeira em cobre com contorno branco, dentro de um selo arredondado + "Sebo de / Hardware" em duas linhas (Inter regular em cima, TMT Limkin em baixo, em azul-petróleo).

### 2.4 Paleta (p. 8)
| Papel | Nome no projeto | Hex | Uso |
|---|---|---|---|
| Cor principal | Cobre | `#E47853` | Marca, blocos de destaque, preço em destaque grande, selo |
| Cor secundária | Petróleo | `#2A5E70` | Texto de marca, header, rodapé, superfícies escuras, botões primários |
| Apoio | Mostarda | `#F0C344` | Blocos de seção, selos "peça única", estados de destaque |
| Apoio | Tomate | `#DB5242` | Promoções, urgência, erros (em versão escurecida) |
| Apoio | Terra | `#7B4634` | Blocos editoriais, depoimentos, rodapé alternativo |
| Fundo | Creme rosado | `#F5E8E2` | Fundo base dos slides e do site |

> Observação: o PDF declara `#E47853`, mas o swatch renderizado amostrou `#FF8254`. Usar `#E47853` (o valor escrito) e confirmar com o designer.

### 2.5 Tipografia (p. 9)
- **TMT Limkin** — principal, serifada, peso pesado, estética vintage. Títulos, preços grandes, números de especificação.
- **Inter** — secundária, legibilidade. Interface, corpo, formulários, tabelas de especificação.

### 2.6 Aplicações (p. 10–12)
- **Embalagem** com faixa branca de especificação: `DDR4 / PC4-25600 · 8GB / CL22 · 3200MHZ / SODIMM · KD32S22/8G`. **Esta etiqueta vira o elemento-assinatura do site** (ver §5).
- **Mockup do site** já sugere: barra de anúncio, header com busca central, carrinho com contador, chips de categoria com ícone, banner cobre "DEPOIS DE TANTO GARIMPAR" com toupeira, título "Peças boas. Novas possibilidades.", indicador "Novidades toda semana", "Ordenar por: Em destaque", grade com selo de desconto verde (`-33%`), coração de favorito e **selo de condição "Muito bom"**.

### 2.7 Contraste (calculado) — regras obrigatórias
| Combinação | Razão | Uso permitido |
|---|---|---|
| Branco sobre Cobre `#E47853` | 2,95 | **Proibido para texto.** Só ícones grandes/decoração |
| Tinta `#152A31` sobre Cobre | 5,05 | Texto em botões e blocos cobre |
| Cobre sobre Creme | 2,46 | **Proibido para texto** |
| Cobre-texto `#A0441F` sobre Creme | 5,24 | Links, preços e destaques em texto |
| Petróleo sobre Creme | 5,97 | Títulos e texto de marca |
| Branco sobre Petróleo | 7,16 | Botão primário |
| Tinta sobre Mostarda | 7,21 | Blocos mostarda |
| Branco sobre Tomate-escuro `#B8402F` | 5,51 | Badges de promoção e erro |
| Tinta `#152A31` sobre Creme | 12,45 | Corpo de texto |

---

## 3. Análise das referências — uma por uma

### 3.1 Shop (Shopify) — 147 telas do Mobbin (`Shop Web Feb 2026`)
Fluxo completo de um marketplace. Telas agrupadas pelo que mostram:

| Telas | O que mostram | O que levamos | O que descartamos |
|---|---|---|---|
| 001, 008–010 | Home: logo central + busca grande, colagem de cards de produto flutuando com mini-pessoas; trilho de ícones à esquerda | **Colagem flutuante de peças** em volta do título no hero; **trilho lateral de ícones** no desktop (Início, Categorias, Carrinho, Ofertas, Salvos) | Roxo do Shop; mini-pessoas 3D |
| 002–007, 142–146 | Login sem senha: e-mail → código de 6 dígitos → check → "Entrando…" | **Login por e-mail + código OTP** (InputOTP), passkey opcional | — |
| 009–010 | Busca com sugestões e histórico | Popover de sugestões + histórico recente | — |
| 011–024, 055–059 | Busca conversacional com IA: "pensando", passos, grupos de produtos, comparativo lado a lado com "por que escolher", chips de pergunta seguinte, feedback 👍👎, histórico de conversas e excluir conversa | **Fase 2: assistente "Toupeira"** com mesmos padrões (grupos, comparativo, chips de refinamento, feedback, histórico) | — |
| 016–018, 053–054, 060–067 | Resultados: linha de chips de filtro com dropdown, "Lojas relacionadas", grade de 6 colunas, "Mais resultados", "Buscas relacionadas", vazio "Nenhum resultado", skeleton, gaveta lateral de filtros (ordenar, categoria, cor, tamanho, preço com slider e campos, avaliações "& acima", entrega para CEP), botões Limpar/Concluir | **Chips de filtro + gaveta completa**; slider de preço com campos; skeleton com a forma real dos cards; estado vazio com ação | "Lojas relacionadas" (somos loja única) → vira **"Garimpos relacionados"** (coleções) |
| 025–030, 042–052 | PDP: miniaturas verticais, imagem grande em card, vendedor + nota, título, estrelas, preço, frete no checkout, variante em pílulas, quantidade, **Comprar agora (preto) + Adicionar ao carrinho (marca)**, assinar e economizar, Salvar/Compartilhar, descrição com "ver mais", política de troca, avaliações com histograma e gaveta (buscar, ordenar, filtrar), "Mais da loja", lightbox, contato, denunciar, toast "link copiado", botão com spinner → "Adicionado" | Estrutura quase inteira da PDP; **botão que vira "Adicionado ✓"**; gaveta de avaliações com histograma; lightbox | "Assinar e economizar" (não se aplica a usado) → vira **"Avise-me quando aparecer outra igual"** |
| 031–041 | Página de loja tomada pela cor da marca (Bones vermelho): vídeo, chips de categoria, filtros, painel com avaliações/endereço/políticas/contato | **Páginas de categoria com "takeover" de cor** (GPUs em petróleo, Memórias em mostarda, Armazenamento em terra…) | — |
| 068–069 | Explorar: blocos de categoria coloridos + trilhos por categoria | **Grade de categorias em blocos de cor** da paleta | — |
| 070–072 | Carrinho: vazio com "Vistos recentemente"; agrupado por loja, subtotal, "Continuar para o checkout", "Salvos" | Carrinho em página + **mini-carrinho em Sheet**; vazio com vistos recentemente | Agrupamento por loja |
| 073–093 | Checkout em 2 colunas (form à esquerda, resumo fixo à direita): contato, OTP por telefone, entrega com autocomplete de endereço, métodos de frete com skeleton, pagamento (à vista / parcelado), cartão, cupom com erro inline, opt-in SMS, "Você também pode gostar", Pagar agora | **Checkout de uma página em 2 colunas**, adaptado ao Brasil: **CEP → ViaCEP**, Pix com desconto, cartão com parcelas, boleto; cupom com erro inline | Opt-in SMS longo |
| 085–103 | Pós-compra: oferta com cronômetro, obrigado + pesquisa ("como nos conheceu" em chips, NPS 0–10), detalhes do pedido, indicação com link e compartilhar | Obrigado + pedido + **pesquisa curta em chips** + **indicação** ("Indique um garimpeiro") | Oferta com cronômetro (agressivo para o público) — opcional, desligado |
| 104–115 | Ofertas: saldo "Shop Cash", abas por categoria, carrosséis por loja com desconto, menu "Não tenho interesse", denunciar, toasts | **Página "Ofertas do garimpo"** com abas por categoria; cashback vira **"Moedas de cobre"** (fase 3) | Denunciar loja |
| 116–141, 147 | Conta: seguindo, salvos, parcelamentos, pedidos, detalhe do pedido com rastreio, recibo em modal, suporte, configurações em cards, conta e login, endereços, passkeys, privacidade, excluir conta com código | **Área do cliente** com sidebar: Pedidos, Rastreio, Salvos, Alertas, Peças vendidas (trade-in), Endereços, Conta, Privacidade (LGPD: exportar/excluir dados) | Recibos de loja física |
| todas | **Barra flutuante fixa embaixo** "What are you shopping for today?" | **Barra flutuante "O que você está garimpando?"** — no MVP abre a busca; na fase 2 vira o assistente | — |

### 3.2 Shop.com (home ao vivo)
- Header: logo, Explorar, Ofertas, busca central com botão "Ask", ícones e "Entrar".
- Linha de **chips de categoria com ícone redondo** (igual ao mockup do PDF).
- Hero em carrossel grande arredondado com controle de pausa.
- "Lojas em alta": cards com capa + 2 miniaturas de produto.
- **Marquee de palavras gigantes de categoria** ("Beauty Women…") com imagem atravessando a palavra.
- "Em destaque": mosaico editorial com títulos sobre imagem.
- **Título com imagem dentro da frase** ("Discover something [cadeira] you love").
- **Levamos:** chips com ícone, marquee de categorias, título com peça embutida na frase, mosaico editorial para "Setups montados com peças do sebo".

### 3.3 Zellerfeld
- Fundo preto, barra de anúncio, busca em caixa-alta monoespaçada, CTA "Create" contornado em laranja.
- **Hero "Raffle open"**: bloco laranja sólido + produto em card ao lado, botão "Enter the raffle".
- Trilhos horizontais "New In" com selo **SOLD OUT** e bolinhas de cor.
- **Rankings Top 1–5** em três colunas (tênis, mules, botas).
- "In high demand" (cards lifestyle), **"Styles under 120"** (prateleira por faixa de preço), "Perfect Fit" (trilho de avaliações), **"Top creators"** (ranking com setas de subida/descida), vídeos curtos, rodapé com wordmark gigante.
- **Levamos:**
  - **"Peça única / Vendido"**: no sebo cada item usado é unidade única. Selo "Vendido" mantém o card visível com overlay e botão "Avise-me quando aparecer outra".
  - **Rankings "Mais garimpados da semana"** por categoria (GPUs, Memórias, SSDs), com setas de subida/descida.
  - **Prateleiras por preço**: "Até R$ 150", "Até R$ 300", "Até R$ 600" — conversa direto com o público de orçamento curto.
  - **"Garimpo relâmpago"**: drop semanal de peças raras (análogo ao raffle) — fase 2.
  - Wordmark gigante no rodapé.
- **Descartamos:** tema escuro como base (a marca é clara e vintage) e mono para tudo.

### 3.4 Busy Bee Honey
Removida do projeto em 17/12/2026 por decisão do cliente: não é a proposta do Sebo de Hardware.

### 3.5 SOTF (o HTML salvo veio sem CSS e sem imagens; o site ao vivo bloqueia acesso automatizado)
Analisado pela estrutura do HTML:
- **Mega-menu** por Mulher/Homem → categorias → marcas → "Ver tudo", com blocos "Focus On", "Most searched", "Special projects", colaborações (Autry × SOTF).
- Sliders editoriais com fade, slider de marcas, "New arrivals" com nome em duas linhas (marca + modelo).
- **Levamos:** **mega-menu por categoria de componente → marcas (NVIDIA, AMD, Intel, Kingston, Corsair…) → "Mais procurados"** e um bloco editorial "Em foco"; nome do produto em duas linhas (marca em cima, modelo em baixo).

### 3.6 Síntese: o que fica de cada uma
| Pilar | Vem de |
|---|---|
| Identidade, cores, tipos, toupeira, etiqueta de especificação | PDF |
| Fluxos de produto (busca, filtros, PDP, carrinho, checkout, conta, login, IA) | Shop/Mobbin |
| Navegação por categoria, marquee de categorias, mosaico editorial | Shop.com |
| Escassez (peça única/vendido), rankings, prateleiras por preço, drops | Zellerfeld |
| Atmosfera vintage, blocos de cor, título gigante, rastreabilidade, avaliações coloridas, wordmark no rodapé | Busy Bee |
| Mega-menu por marca, "mais procurados" | SOTF |

---

## 4. Particularidades do nicho que o layout precisa resolver

O público compra usado com medo. Cada tela precisa responder: **"funciona?", "é compatível?", "vale a pena vs. novo?" e "e se der problema?"**

1. **Condição padronizada** — escala de 4 níveis com cor e texto (nunca só cor):
   `Impecável` · `Muito bom` · `Bom` · `Com marcas` (com descrição do que cada um significa em um popover).
2. **Testado de verdade** — selo "Testado" + aba "Testes" na PDP: stress test, temperaturas, benchmark, print/vídeo do teste, data e responsável.
3. **Comparação com o novo** — "Nova: R$ 1.899 · Aqui: R$ 1.149 · você economiza 39%". Esse é o dado que mais converte para esse público.
4. **Compatibilidade** — atributos estruturados (socket, geração DDR, formato, TDP, conector PCIe, consumo) e verificador "Vai funcionar no meu PC?" (fase 2, com o assistente).
5. **Desempenho em jogos** — "Roda Valorant a ~240 FPS em 1080p" para GPUs/CPUs (fase 2, dados curados).
6. **Peça única** — estoque 1 por item; o card mostra "Peça única" e, depois de vendido, "Vendido" com "Avise-me".
7. **Garantia e confiança** — 90 dias (garantia legal de produto durável usado, CDC art. 26), política de troca, nota de clientes e selo "Testado" sempre visíveis perto do preço.
8. **Brasil** — preço à vista no Pix com desconto + parcelamento sem juros, frete por CEP, ViaCEP, CPF no checkout, LGPD.
9. **Sustentabilidade** — contador "X kg de e-lixo evitados" (fase 2) e mensagem curta na PDP.
10. **Venda sua peça (trade-in)** — "Tem peça parada? A Toupeira compra." (fase 3; formulário + cotação).

---

## 5. Direção visual — "Garimpo de bancada"

### 5.1 Conceito
**Uma bancada de garimpo vintage:** blocos de cor sólida como caixas de peças, etiquetas de especificação como as da embalagem, títulos grandes em TMT Limkin e a toupeira como guia. Não é um "tech store" escuro com neon. É um sebo: quente, organizado, honesto e com cara de achado.

### 5.2 Elemento-assinatura (onde gastamos a ousadia)
**A Etiqueta de Garimpo.** A faixa branca da embalagem do PDF vira o componente central do card de produto e da PDP:

```
┌──────────────────────────────┐
│ [foto real da peça, fundo creme]  ♡ │
│ Peça única          Muito bom ● │
├──────────────────────────────┤  ← faixa-etiqueta (branca, borda fina petróleo)
│ DDR4        8GB        3200MHZ │  ← TMT Limkin, números grandes
│ PC4-25600   CL22       SODIMM  │  ← Inter pequena
│ KD32S22/8G                     │
├──────────────────────────────┤
│ Kingston                       │
│ Fury Beast 8GB                 │
│ R$ 89  no Pix   Nova: R$ 149   │
└──────────────────────────────┘
```

Cada categoria define as 3 especificações-chave da etiqueta (GPU: VRAM / barramento / TDP · CPU: núcleos / clock / socket · SSD: capacidade / interface / leitura · Fonte: watts / certificação / modular). **Todo o resto da interface fica quieto** para a etiqueta brilhar.

### 5.3 Momento de motion único
**A toupeira cava.** Um só momento orquestrado: no hero da home, a toupeira emerge de um "buraco" e empurra a primeira peça para cima (≈900 ms, uma vez por sessão, desligado com `prefers-reduced-motion`). Fora disso, motion só responde a ação do usuário: adicionar ao carrinho, abrir gaveta, trocar filtro, copiar link. Estados de carregamento usam o texto "Cavando…" com um ícone discreto, nunca animação em loop chamativa.

### 5.4 Tokens

**Cores (tokens semânticos shadcn):**
| Token | Valor | Nota |
|---|---|---|
| `--background` | `#F5E8E2` | creme rosado do PDF |
| `--surface` (card) | `#FFFFFF` | faixa-etiqueta e cards |
| `--foreground` | `#152A31` | tinta (petróleo quase preto, não cinza neutro) |
| `--primary` | `#2A5E70` | petróleo; texto branco |
| `--brand` | `#E47853` | cobre; texto `--foreground` |
| `--brand-text` | `#A0441F` | cobre acessível para texto/links |
| `--accent-mustard` | `#F0C344` | |
| `--destructive` | `#B8402F` | tomate escurecido, texto branco |
| `--accent-earth` | `#7B4634` | texto creme |
| `--success` | a definir com o designer (verde do selo de desconto do mockup) | checar contraste ≥ 4,5 |
| `--border` | `#2A5E70` a ~20% | linhas da etiqueta |

**Modo escuro:** fase 3 (a identidade é clara). Mesmo assim os tokens nascem semânticos para não travar.

**Tipografia:**
| Papel | Fonte | Escala (desktop / mobile) |
|---|---|---|
| Display hero | TMT Limkin | 120 / 56 px, entrelinha 0,9 |
| H1 | TMT Limkin | 64 / 40 |
| H2 | TMT Limkin | 40 / 28 |
| H3 | Inter 600 | 22 / 20 |
| Números da etiqueta | TMT Limkin | 28 / 22, tabular |
| Corpo | Inter 400 | 16 / 16, entrelinha 1,55, máx. 70 caracteres |
| Pequeno | Inter 500 | 13 / 13 |
| Preço | TMT Limkin | 32 / 28 |

Proibições: rótulos em caixa-alta espaçada acima de cada título, palavra isolada colorida em título, monoespaçada para metadados, "→" grudado em todo botão.

**Forma e espaço:** raio com hierarquia (etiqueta `4px`, cards `12px`, blocos de seção `28px`, pílulas `999px`), escala de espaço 4/8/12/16/24/32/48/64/96, container 1320 px, grade de 12 colunas, gutter 16 px no mobile.

**Ícones:** Lucide para interface + set próprio de ícones de componente (GPU, CPU, RAM, SSD, fonte, placa-mãe, gabinete, periféricos) no traço do logo, para os chips de categoria.

### 5.5 Revisão anti-template (exigência do frontend-design)
- **Risco:** creme + acento terracota é um dos visuais "padrão de IA". **Aqui é obrigatório** porque o PDF fixa essa paleta, então a diferenciação vem de: petróleo como cor estrutural (header, rodapé, botões), blocos sólidos de mostarda/terra/tomate como no Busy Bee, a etiqueta de especificação e a toupeira. O cobre nunca é a única cor de acento.
- **Risco:** grade de cards idênticos com sombra cinza. **Correção:** cards sem sombra, com a faixa-etiqueta como estrutura; destaque por blocos de cor, não por sombra.
- **Risco:** numeração 01/02/03 decorativa. **Correção:** só nos rankings (que são, de fato, sequência).

---

## 6. Arquitetura do front

```
app/
  (loja)/
    page.tsx                      Home
    c/[categoria]/page.tsx        Listagem por categoria (takeover de cor)
    busca/page.tsx                Resultados de busca
    p/[slug]/page.tsx             PDP
    ofertas/page.tsx              Ofertas do garimpo
    garimpos/[colecao]/page.tsx   Coleções editoriais e prateleiras por preço
    carrinho/page.tsx
    sobre/ · garantia/ · como-testamos/ · ajuda/
  (checkout)/checkout/page.tsx    Layout próprio, sem distrações
  (checkout)/pedido/[id]/obrigado/page.tsx
  (conta)/conta/{pedidos,pedidos/[id],salvos,alertas,enderecos,dados,privacidade}/page.tsx
  entrar/page.tsx                 Login por e-mail + código
  not-found.tsx · error.tsx · loading.tsx
components/
  ui/            ← shadcn (Base UI)
  marca/         ← Logo, Toupeira, Marquee, EtiquetaGarimpo, SeloCondicao, SeloTestado
  produto/       ← CardProduto, GaleriaProduto, BlocoCompra, FichaGarimpo, ComparaNovo, TabelaSpecs
  busca/         ← BarraGarimpo (flutuante), SugestoesBusca, ChipsFiltro, GavetaFiltros
  carrinho/ · checkout/ · conta/ · layout/ (Header, MegaMenu, TrilhoLateral, NavInferiorMobile, Rodape)
lib/
  api/           ← interface Repositorio + implementação mock (trocável)
  mocks/         ← fixtures: 120+ produtos reais por categoria, fotos placeholder
  format.ts      ← moeda BRL, parcelas, CEP, CPF
  schemas/       ← zod
```

**Bibliotecas:** shadcn/ui (Base UI), `motion` para animações, `nuqs` para estado de filtros na URL, `zustand` com persistência para carrinho/salvos, `react-hook-form` + `zod`, `embla-carousel` via componente Carousel do shadcn, `next/font` local para TMT Limkin + Inter.

**Componentes shadcn previstos:** Button, Badge, Card, Carousel, Sheet, Drawer, Dialog, Popover, Tooltip, HoverCard, DropdownMenu, NavigationMenu (mega-menu), Command (busca), Tabs, Accordion, Slider, Checkbox, RadioGroup, ToggleGroup, Select, Combobox, Input, InputOTP, InputGroup, Field/FieldGroup, Skeleton, Sonner (toasts), Breadcrumb, Pagination, Avatar, Separator, ScrollArea, Progress, Table, Spinner, Empty.

---

## 7. Páginas — especificação e wireframes

### 7.1 Header e navegação global
**Desktop:**
```
┌ Barra de anúncio (petróleo): "10% off no Pix · Garantia de 90 dias em tudo" ───────────┐
│ [Logo]  Categorias▾  Ofertas  Como testamos   [🔍 O que você está garimpando?   ]  ♡ 🛒(2) Entrar │
│ (GPU)(CPU)(Memória)(SSD)(Fonte)(Placa-mãe)(Gabinete)(Periféricos)(Notebooks)  ← chips com ícone │
└────────────────────────────────────────────────────────────────────────────────────────┘
```
- "Categorias" abre o **mega-menu** (SOTF): coluna de categorias → marcas → "Mais procurados" → bloco "Em foco" com imagem.
- Header encolhe ao rolar (esconde chips, mantém busca).

**Mobile:** header compacto (logo + busca + carrinho), **nav inferior** (Início · Categorias · Buscar · Salvos · Conta) e **barra flutuante "O que você está garimpando?"** acima da nav, como no Shop.

### 7.2 Home
```
┌─────────────────────────────────────────────────────────────┐
│ HERO (cobre)                                                │
│  DEPOIS DE TANTO                          [toupeira emerge   │
│  GARIMPAR          ← TMT Limkin gigante    empurrando GPU]   │
│  Peças testadas, com garantia, por até 60% menos que novas. │
│  [Ver o que chegou]   [Como testamos]                        │
├ MARQUEE petróleo: Testado · 90 dias de garantia · Pix -10% · Peça única ┤
│ Chegou essa semana  ● Novidades toda semana        [Ver tudo]│
│ [card][card][card][card][card][card]  ← trilho horizontal    │
├─────────────────────────────────────────────────────────────┤
│ BLOCOS DE CATEGORIA (grade de cor: GPU petróleo, RAM mostarda, SSD terra…) │
├─────────────────────────────────────────────────────────────┤
│ Garimpo por orçamento: [Até R$150] [Até R$300] [Até R$600] [Até R$1.000] │
│ prateleira da faixa ativa                                     │
├─────────────────────────────────────────────────────────────┤
│ Mais garimpados da semana                                     │
│  GPUs 1–5 ▲▼ │ Processadores 1–5 │ Memórias 1–5              │
├─────────────────────────────────────────────────────────────┤
│ BLOCO MOSTARDA: "Conheça sua peça" — como cada item é testado │
│ (4 passos reais: recebemos → limpamos → testamos → etiquetamos) │
├─────────────────────────────────────────────────────────────┤
│ Setups montados com peças do sebo (mosaico editorial)         │
├─────────────────────────────────────────────────────────────┤
│ Avaliações em cards coloridos (cobre/petróleo/mostarda/terra) │
├─────────────────────────────────────────────────────────────┤
│ BLOCO TERRA: "Tem peça parada? A Toupeira compra." (fase 3)  │
├─────────────────────────────────────────────────────────────┤
│ RODAPÉ petróleo + wordmark "Sebo de Hardware" gigante         │
└─────────────────────────────────────────────────────────────┘
```

### 7.3 Listagem (categoria e busca)
```
┌ Breadcrumb · "Placas de vídeo" (H1, takeover petróleo no topo) · 148 peças ┐
│ [⚙ Filtros] (Condição▾)(Preço▾)(Marca▾)(VRAM▾)(Testado)(Pix) …  Ordenar: Em destaque▾ │
├────────────────────────────────────────────────────────────┤
│ grade 4 col desktop / 2 col mobile de CardProduto (etiqueta)│
│ … Vendido (overlay + "Avise-me")                            │
│ [Carregar mais]  ← paginação com contagem "48 de 148"       │
│ Buscas relacionadas (chips)                                 │
└────────────────────────────────────────────────────────────┘
```
- Filtros por categoria são definidos em dados (GPU: VRAM, chipset, consumo; RAM: DDR, capacidade, frequência, formato…).
- Gaveta de filtros (Sheet desktop / Drawer mobile) com Limpar/Ver N peças.
- Estado na URL (nuqs) — link compartilhável.
- Vazio: "Nenhuma peça com esses filtros. Remova 'VRAM 12 GB' para ver 9 peças." + botão.
- Skeleton com a forma da etiqueta.

### 7.4 PDP
```
┌──────────────────────────────┬──────────────────────────────┐
│ miniaturas │ FOTO REAL GRANDE │ Kingston                     │
│ (vertical) │ (zoom/lightbox)   │ Fury Beast 8GB DDR4 (H1)     │
│            │                   │ ★4,8 (126) · Peça única       │
│            │                   │ [Muito bom ⓘ] [Testado ✓]    │
│            │                   │ R$ 89 no Pix                  │
│            │                   │ ou 3× de R$ 33 sem juros      │
│            │                   │ Nova: R$ 149 · economia de 40%│
│            │                   │ [Comprar agora] [Adicionar]   │
│            │                   │ Frete: [CEP____] Calcular     │
│            │                   │ ✓ 90 dias de garantia  ✓ 7 dias para devolver │
│            │                   │ ♡ Salvar   ↗ Compartilhar     │
├──────────────────────────────┴──────────────────────────────┤
│ ETIQUETA DE GARIMPO ampliada (specs-chave)                   │
│ Abas: Ficha de garimpo · Especificações · Testes · Compatibilidade · Avaliações │
│ Ficha de garimpo: ID SH-000482 · origem · uso estimado · o que testamos · fotos de defeitos reais │
├─────────────────────────────────────────────────────────────┤
│ Combina com essa peça (compatíveis) · Vistos recentemente    │
└─────────────────────────────────────────────────────────────┘
```
- Mobile: galeria em carrossel full-width + **barra de compra fixa embaixo** (preço + Adicionar).
- Botão "Adicionar" → spinner → "Adicionado ✓" + mini-carrinho abre (padrão Shop 044–046).
- Peça vendida: compra desabilitada, "Avise-me quando aparecer outra" (cadastra alerta).

### 7.5 Carrinho
- Mini-carrinho em Sheet ao adicionar; página `/carrinho` completa.
- Itens com etiqueta resumida, remover, mover para salvos (quantidade fixa em 1 por ser peça única).
- Resumo: subtotal, frete por CEP, desconto Pix, total, parcelas.
- Aviso honesto de escassez: "Peças únicas não ficam reservadas no carrinho."
- Vazio: "Seu carrinho está vazio. Que tal começar pelas peças que chegaram essa semana?" + trilho.

### 7.6 Checkout (layout próprio)
```
┌ Logo ─────────────────────────────── Compra segura ┐
│ 1 Contato: e-mail (ou "Entrar")        │ Resumo fixo │
│ 2 Entrega: CEP → ViaCEP preenche;      │ itens       │
│   nome, CPF, número, complemento       │ cupom       │
│   Frete: [PAC][SEDEX][Retirada] skeleton│ subtotal    │
│ 3 Pagamento: (Pix -10%) (Cartão até 10×)│ frete       │
│   (Boleto)                             │ total       │
│ [Finalizar compra]                     │             │
└──────────────────────────────────────────────────────┘
```
- Uma página, seções que se fecham ao concluir, validação inline com zod e erros que dizem o que corrigir.
- Mobile: resumo vira acordeão no topo ("Ver resumo · R$ 238").
- Pix: tela de QR code + "copia e cola" + contagem do prazo de pagamento (mock).

### 7.7 Pós-compra
Obrigado com número do pedido, status, resumo, **pesquisa de 1 pergunta em chips** ("Como conheceu a gente?"), **indicação** ("Indique um garimpeiro: vocês dois ganham R$ 20"), "Continuar garimpando".

### 7.8 Conta
Sidebar (desktop) / lista (mobile): **Pedidos** (lista + detalhe com linha do tempo de rastreio e recibo em modal), **Salvos**, **Alertas de peça** ("Avise-me"), **Endereços**, **Dados e login**, **Privacidade (LGPD)**: baixar meus dados, excluir conta com confirmação por código.

### 7.9 Login
Tela única: e-mail → código de 6 dígitos (InputOTP) → "Entrando…". Sem senha. Toupeira pequena no topo.

### 7.10 Páginas de confiança
`/como-testamos` (processo real com fotos e checklist por categoria), `/garantia` (90 dias, como acionar), `/ajuda` (FAQ em Accordion), `/sobre` (história + conceito do garimpo + sustentabilidade).

### 7.11 Estados globais
404 ("Essa página a Toupeira não achou" + busca), erro (o que aconteceu + tentar de novo), offline, carregamento ("Cavando…" + skeleton).

---

## 8. Fase 2 — Assistente "Toupeira" (IA)
Padrões copiados do Shop 011–024 e 055–059, com o Claude como modelo (`claude-sonnet-5-5` para respostas, chamado por rota de servidor Next.js; nunca expor chave no cliente):
- Barra flutuante vira entrada do assistente ("Quero uma placa para rodar Valorant em 144 fps até R$ 800").
- Resposta com passos visíveis ("Procurando GPUs…"), grupos de resultados, **comparativo de 2 peças com "por que escolher"**, chips de refinamento ("Tenho fonte de 500 W", "Meu processador é Ryzen 5 3600"), feedback 👍👎 e histórico de conversas com excluir.
- Ferramentas do modelo: `buscar_pecas`, `verificar_compatibilidade`, `estimar_fps`, ligadas ao repositório de dados.
- Também na fase 2: "Garimpo relâmpago" (drop semanal), verificador de compatibilidade na PDP, FPS estimado, contador de e-lixo evitado.

**Fase 3:** venda sua peça (trade-in), Moedas de cobre (cashback), modo escuro, "Monte seu PC".

---

## 9. Roteiro de execução (fases, entregas e skills)

### Fase 1 — Fundação do projeto
1. `npx create-next-app@latest` (TypeScript, App Router, Tailwind, ESLint) e `git init`.
2. **shadcn:** `npx shadcn@latest init` escolhendo **Base UI** como biblioteca de primitivos; rodar `npx shadcn@latest info --json` e confirmar `base`.
3. **migrate-radix-to-base:** preflight — confirmar que não há nenhum `@radix-ui/*` no `package.json`; registrar a regra no README.
4. **impeccable `init`:** escrever `PRODUCT.md` com público, conceito do garimpo, tom de voz e restrições (conteúdo das §2 e §4 deste plano).
5. Fontes locais (TMT Limkin + Inter) via `next/font/local`; logo e toupeira em `components/marca`.
6. Camada `lib/api` + fixtures mock (≥ 120 produtos realistas em 8 categorias, cada um com condição, testes, preço novo e etiqueta).
**Entrega:** projeto rodando, PRODUCT.md, dados mock.

### Fase 2 — Design system
1. **impeccable new-work** + **frontend-design:** fechar o mundo visual e escrever `DESIGN.md` (tokens da §5.4, regras de contraste da §2.7, proibições da §5.5).
2. **shadcn:** aplicar tokens em `globals.css` (variáveis semânticas), criar variantes de marca (Button `brand`, Badge de condição).
3. Componentes de marca: Logo, Toupeira (SVG animável), Marquee, **EtiquetaGarimpo**, SeloCondicao, SeloTestado, ComparaNovo, Preço (Pix + parcelas).
4. Página `/design-system` interna com todos os componentes e estados.
5. **emil-design-eng:** estados de press/hover/focus, curvas e durações padrão (tokens `--ease-out`, `--dur-fast/base`).
6. **web-design-guidelines** sobre os componentes.
**Entrega:** DESIGN.md + biblioteca de componentes revisada.

### Fase 3 — Comps visuais
1. **image-to-code:** gerar imagens de referência grandes, **uma por seção** (hero, blocos de categoria, ranking, bloco "Conheça sua peça", card, PDP topo, PDP ficha, checkout, mobile home, mobile PDP), seguindo DESIGN.md.
2. **impeccable `shape`** para Home, Listagem, PDP e Checkout com os comps.
3. **playwright-cli:** guardar screenshots das referências ao lado dos comps para comparação.
4. Aprovação do cliente antes de construir.
**Entrega:** comps aprovados.

### Fase 4 — Layout global
Header, mega-menu (NavigationMenu), chips de categoria, trilho lateral desktop, nav inferior + barra flutuante mobile, rodapé com wordmark, 404/erro/loading.
Skills: shadcn · emil-design-eng (mega-menu, sheet, header que encolhe) · playwright-cli (screenshots 375/768/1440) · impeccable critique · web-design-guidelines · webapp-testing (navegação por teclado e links).

### Fase 5 — Home
Hero com momento da toupeira, marquee, "Chegou essa semana", blocos de categoria, prateleiras por orçamento, rankings, "Conheça sua peça", mosaico de setups, avaliações, CTA trade-in (placeholder).
Skills: image-to-code (fidelidade ao comp) · shadcn · emil-design-eng (único momento de motion + `prefers-reduced-motion`) · playwright-cli · impeccable critique · web-design-guidelines · webapp-testing.

### Fase 6 — Listagem e busca
Chips de filtro, gaveta de filtros, ordenação, estado na URL, carregar mais, skeleton, vazio, sugestões e histórico de busca (Command), takeover de cor por categoria.
Skills: shadcn · emil-design-eng · webapp-testing (aplicar/remover filtros, URL, vazio) · impeccable critique · web-design-guidelines.

### Fase 7 — PDP
Galeria + lightbox, bloco de compra, etiqueta ampliada, abas (Ficha, Specs, Testes, Compatibilidade, Avaliações com histograma e gaveta), frete por CEP, Avise-me, compartilhar com toast, barra fixa mobile, "Combina com essa peça".
Skills: image-to-code · shadcn · emil-design-eng (Adicionar → Adicionado, lightbox, gaveta) · webapp-testing · impeccable critique · web-design-guidelines.

### Fase 8 — Carrinho, checkout e pós-compra
Mini-carrinho, página de carrinho, checkout de uma página (ViaCEP real, frete/pagamento mock, Pix com QR mock, cupom com erro), obrigado + pesquisa + indicação.
Skills: shadcn (Field/FieldGroup, RadioGroup, InputOTP) · emil-design-eng · **webapp-testing (fluxo completo ponta a ponta)** · impeccable `harden` (erros, campos inválidos, CEP inexistente, peça vendida no meio do checkout) · web-design-guidelines.

### Fase 9 — Login, conta e páginas de confiança
Login por código, área do cliente completa, LGPD, /como-testamos, /garantia, /ajuda, /sobre.
Skills: shadcn · emil-design-eng · webapp-testing · impeccable critique · web-design-guidelines.

### Fase 10 — Qualidade
1. **impeccable `audit`** (a11y, performance, responsivo) + **`adapt`** (mobile real) + **`polish`**.
2. **web-design-guidelines** em todos os arquivos de UI.
3. **chrome-devtools:** LCP, CLS, INP, imagens, fontes, bundle, rede; metas: LCP < 2,5 s, CLS < 0,1, INP < 200 ms em mobile médio.
4. **migrate-radix-to-base:** varredura final, zero `@radix-ui/*`.
5. **emil-design-eng:** revisão de todas as transições (tabela Antes/Depois).
6. **impeccable `detect`** sobre todos os arquivos alterados.

### Fase 11 — Testes e entrega
1. **webapp-testing:** suíte Playwright cobrindo home, busca, filtros, PDP, carrinho, checkout (Pix e cartão), login por código, conta, 404.
2. **playwright-cli:** screenshots finais 375/768/1440 de todas as páginas e vídeo do fluxo de compra.
3. **chrome-devtools:** relatório final de performance.
4. Documento de handoff: como trocar o mock por backend real (contrato da `lib/api`).

### Fase 12 (posterior) — IA e recursos avançados
Assistente Toupeira, compatibilidade, FPS, Garimpo relâmpago, e-lixo evitado. Repete o ciclo obrigatório de skills.

---

## 10. Critérios de aceite do MVP
- Todas as páginas das §7.1–7.11 funcionando com dados mock, em 375, 768 e 1440 px.
- Contraste AA em todo texto (regras da §2.7); foco visível; navegação completa por teclado; `prefers-reduced-motion` respeitado.
- Fluxo busca → PDP → carrinho → checkout → obrigado coberto por teste automatizado e passando.
- Core Web Vitals dentro das metas da Fase 10.
- Zero dependência `@radix-ui/*`; todos os componentes via shadcn sobre Base UI.
- Cada página passou por `impeccable critique` e `web-design-guidelines` sem pendências graves.

## 11. Pendências com o cliente
1. Confirmar o hex do cobre (`#E47853` escrito vs. `#FF8254` renderizado no PDF).
2. Definir o verde do selo de desconto (aparece no mockup, não está na paleta).
3. Enviar SVGs do logo/toupeira e os arquivos da TMT Limkin (licença web).
4. Fotos reais de peças (ou aceitar placeholders até o lançamento).
5. Regras comerciais: % de desconto no Pix, parcelas sem juros, frete grátis acima de X, prazo de garantia (mínimo legal: 90 dias).
6. Escala de condição definitiva e checklist de testes por categoria (alimenta a Ficha de garimpo).
