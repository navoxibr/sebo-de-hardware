# Relatório de qualidade (v2, "Balcão técnico")

O Lighthouse abaixo foi medido em 18/12/2026 sobre o build de produção (`next build` + `next start`), Chromium headless. Build, lint, typecheck, e2e e capturas foram atualizados em 19/12/2026.

## Testes automatizados
`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e`: **97 testes Playwright passaram** (≈33 s na última execução em 19/12/2026).
`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e`: **97 testes Playwright passaram** (≈30 s na última execução em 19/12/2026).
- Navegação, mega-menu, 404, compra protegida, redirecionamento permanente da rota antiga e páginas de confiança; sem rolagem horizontal no mobile.
- Busca, filtros pela URL (coluna lateral no desktop, gaveta e chips no mobile), ordenação, "carregar mais", sugestões e histórico.
- Produto: carrinho persistente, salvar, compartilhar, frete, peça vendida e "Avise-me", lightbox.
- Produto e vendedor: apelido, cidade/UF e data pública de entrada no mock; ficha e testes identificados como informados pelo vendedor; denúncia em sucesso de demonstração e erro; HTML sem e-mail ou CPF.
- Página de modelo: ficha, preço de referência por condição e amostras, histórico de seis meses com tabela equivalente, filtro e ordenação de anúncios, links de volta à unidade.
- Perfil público (`/vendedor/[apelido]`): anúncios ativos com `CardProduto`, avaliações paginadas, reputações independentes de vendedor e comprador, estado sem avaliações sem nota zero, perfis suspenso/inexistente, formulário de pedido elegível somente no mock e sanitização de e-mail, CPF e endereço.
- Checkout: validação, CPF, CEP, cupom, Pix, cartão inválido e válido, peça vendida no carrinho.
- Conta: sessão e cookie `httpOnly`, redirecionamento seguro, OTP (validação, expiração, reenvio e limite de tentativas), migração de dados legados, pedidos, salvos, alertas, CRUD de endereços e privacidade; KYC com CPF inválido/repetido, modo vendedor na mesma conta, quatro status, bloqueio de publicar/sacar, arquivo acima do limite, envio válido e rejeição do upload.
- PT-BR: rótulos dos componentes, moeda, fuso de São Paulo, links do rodapé e páginas públicas de Termos e Privacidade.
- Catálogo HTTP: mapeamento de produto/oferta/vendedor e regras, cálculo de preço, conversão de reais em centavos, estado reservado, chave publicável e `401` quando o segredo de revalidação está incorreto. Testes usam resposta local simulada; a API real ainda aguarda credenciais e catálogo/contrato de regras do Back.
- Acessibilidade (axe, WCAG 2.2 AA + boas práticas): 18 rotas em desktop e mobile, mais estados abertos (gaveta, popover, mega-menu, mini-carrinho e diálogo de denúncia). O ViaCEP é simulado nos testes.

## Acessibilidade
0 violações do axe nas 18 rotas e estados acima. No Base UI, o guarda de foco interno (`aria-hidden-focus`) é falso positivo conhecido e fica desligado só no teste de estados abertos. A análise dos estados abertos aguarda 250 ms para não medir a transição da gaveta de filtros no meio do fade.

As capturas 375, 768 e 1440 px foram atualizadas em `docs/screenshots`, incluindo `/vendedor/nanda.garimpa` (`perfil-vendedor-*`), `/compra-protegida`, `/como-testamos`, `/ajuda`, `/p/[slug]` disponível e vendido (`produto-vendedor-*`, `produto-vendido-vendedor-*`), `/termos` e `/privacidade`. O build ainda avisa que não encontrou valores de fallback da Mozilla Headline; a fonte principal carregou em 200 no Chromium.

## Desempenho (Lighthouse, perfil mobile com simulação de rede e CPU, com fotos)
| Rota | Perf | A11y | Boas práticas | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` | 96 | 100 | 100 | 100 | 2,8 s | 0 | 50 ms |
| `/c/placas-de-video` | 97 | 100 | 100 | 100 | 2,6 s | 0 | 70 ms |
| `/p/[slug]` | 100 | 100 | 100 | 100 | 1,3 s | 0 | 60 ms |
| `/carrinho` | 100 | 100 | 100 | 63* | 1,2 s | 0 | 30 ms |

\* SEO 63 no carrinho é intencional: a página é `noindex`.

**Meta do plano: LCP < 2,5 s. Home (2,8 s) e listagem (2,6 s) ficam um pouco acima no teste móvel simulado.** A imagem principal já tem `priority` e preload; o hero pesa 64 KB. Ao trocar as fotos ilustrativas por fotos reais, medir de novo e, se preciso, reduzir a dimensão do hero e usar `fetchPriority="high"` na primeira foto da listagem.

Conferência adicional do Chrome DevTools em 19/12/2026, build local em viewport móvel (375 × 812), CPU 4×, Slow 4G e cache ignorado. Este trace usa perfil diferente do Lighthouse acima e não é comparação direta: `/` LCP 2,66 s / CLS 0,01; `/c/placas-de-video` 2,19 s / CLS 0; `/p/samsung-980-500gb-0062` 2,30 s / CLS 0. Console sem avisos ou erros. Para o card #57, o botão de denúncia permaneceu acima da barra fixa de compra ao rolar o bloco em 375 × 812; console sem mensagens. As requisições do navegador ficaram no próprio Next; nenhuma chamada direta à API Medusa apareceu. A API real não foi verificada por falta de URL, chave e catálogo de homologação.

Para o card #30, Chrome DevTools abriu `/vendedor/nanda.garimpa`: console sem erros/avisos, uma única região `main`, sem rolagem horizontal e sem padrões de e-mail, CPF ou endereço no HTML renderizado. As 50 requisições foram para o Next local (página, assets e prefetch); nenhuma chamada direta à API Medusa apareceu. A API real continua sem validação.

## Revisão de interface
Sem `<img>` sem dimensões, `transition: all`, `onPaste`, `user-scalable=no` ou `div` clicável. `impeccable detect` sobre todo o código (exceto `components/ui`): 0 achados. Zero `@radix-ui/*`.

Playwright CLI percorreu o login em 375 × 812 e autenticou no modo mock. O Chrome DevTools confirmou console sem erros; `GET /api/sessao` respondeu `200 {"usuario":null}` para visitante. Depois do login, o cookie `sebo_sessao` foi conferido como `HttpOnly`, `Secure` e `SameSite=Lax`; o `localStorage` continha apenas o carrinho e a flag de migração, sem dados pessoais.

## Mudanças do v2 verificadas
Fundo branco; logo oficial em SVG; Mozilla Headline nos títulos; botões e campos com raio pequeno; card com foto; filtros laterais; textos profissionais; removidos faixa rolante, toupeira ilustrada, animações decorativas, blocos de cor saturada e a página `/design-system`.

## Pendências conhecidas
- Fotos: as 61 do Unsplash são ilustrativas da categoria. Antes do lançamento, trocar por fotos reais de cada peça. Categorias com poucas fotos (armazenamento 3, fontes 2, headsets 2, webcams 1) repetem imagem.
- Rotas de produto ou categoria inexistentes mostram a página de "não encontrada" com status 200 (limitação do Cache Components do Next 16).
- Textos legais e canal de atendimento dependem do cliente; o endpoint de regras e o fluxo real de custódia/contestação aguardam Back #36 e #15. Cidade/UF e data de conta do vendedor aguardam perfil público no Back (#35 e #48). O endpoint de denúncia aguarda Back #12 e #48; o modo mock não persiste relatos. A integração HTTP continua sem validação contra API real por falta de credenciais e catálogo de homologação.

## Card #19 — home e busca de GPUs

`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e`: 89 testes passaram. Os testes cobrem atalhos baseados em anúncios disponíveis, sugestões de modelo, facetas Modelo/Série/VRAM, URL antiga de memória e navegação voltar.

Capturas atualizadas para `/`, `/c/placas-de-video` e `/busca?q=rtx` em 375, 768 e 1440 px. A revisão axe das duas páginas de busca e home passou em desktop e mobile; os controles do carrossel mantêm pausa e movimento reduzido.

Chrome DevTools, viewport 375 × 812, CPU 4×, Slow 4G e cache limpo: home LCP 1,22 s / CLS 0; categoria LCP 1,18 s / CLS 0; busca LCP 1,12 s / CLS 0. Console sem erros ou avisos. Medições locais do build de produção; API real não testada.

As skills `frontend-design`, `impeccable`, `image-to-code`, `shadcn`, `migrate-radix-to-base`, `emil-design-eng`, `web-design-guidelines`, `webapp-testing`, `playwright-cli` e `chrome-devtools` foram aplicadas. O detector Impeccable final retornou 0 achados. A versão instalada do CLI não oferece os subcomandos `layout` e `distill`; as duas revisões foram feitas manualmente conforme as referências lidas.

## Card #20 — página do modelo com referência

`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e`: 97 testes passaram. Os testes cobrem modelo com dados, condição com menos de cinco amostras, modelo sem anúncios, rota inexistente, filtro, ordenação, tooltip por teclado e navegação do anúncio à unidade. Axe passou sem violações em 17 rotas no desktop e no mobile.

Capturas da rota `/modelo/nvidia-geforce-rtx-3060-12gb-0007`: [375 px](docs/screenshots/modelo-375.png), [768 px](docs/screenshots/modelo-768.png) e [1440 px](docs/screenshots/modelo-1440.png). No mobile, a tabela informa que pode ser deslizada; os valores mês a mês continuam disponíveis na tabela sob o gráfico.

Chrome DevTools no build de produção, 375 × 812, CPU 4×, Slow 4G e cache ignorado: LCP 2,26 s, CLS 0, sem overflow horizontal e console sem mensagens. A rota carregou 306,7 kB de JavaScript codificado em 26 recursos Next (296,3 kB transferidos); o gráfico usa SVG inline, sem biblioteca nem bundle de gráfico.

Skills e resultados: `frontend-design` definiu uma página técnica dentro da identidade existente; `impeccable` aplicou as referências Shape e Typeset, mas o carregador CLI falhou ao ser iniciado de `web`, então o contexto e as referências foram lidos manualmente e não houve nova tentativa; `image-to-code` gerou a prévia de estrutura em `docs/referencias/pagina-modelo-previa.png`; `shadcn` confirmou a tabela, tabs e tooltip existentes e que chart não está instalado, portanto foi usado SVG; `migrate-radix-to-base` confirmou Base UI e nenhum import Radix novo; `emil-design-eng` guiou tooltip instantâneo ao focar e passar o ponteiro, com teclado; `web-design-guidelines` revisou todos os arquivos de interface, corrigiu legibilidade e indicação de rolagem mobile e confirmou os estados por axe; `webapp-testing` cobriu os quatro estados e os comportamentos do modelo; `playwright-cli` percorreu e capturou a rota nos três tamanhos acima; `chrome-devtools` mediu JavaScript, LCP, CLS, overflow e console.

O modo HTTP carrega modelo e anúncios, mas não recebeu faixas nem histórico porque a API ainda não expõe esses dados. Nenhum preço de referência da API foi inventado; as amostras do mock estão identificadas como demonstração. A proposta do contrato e a dependência Back #2 constam em `docs/CONTRATO-API.md`; não houve teste na API real.
