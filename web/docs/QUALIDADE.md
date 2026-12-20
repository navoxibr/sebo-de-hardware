# Relatório de qualidade (v3, "Balcão técnico")

O Lighthouse abaixo foi medido em 18/12/2026 sobre o build de produção (`next build` + `next start`), Chromium headless. Build, lint, typecheck, e2e e capturas de checkout foram atualizados em 20/12/2026.

## Testes automatizados
`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e` passaram; 103/103 testes na rodada final do card #24.
- Navegação, mega-menu, 404, compra protegida, redirecionamento permanente da rota antiga e páginas de confiança; sem rolagem horizontal no mobile.
- Busca, filtros pela URL (coluna lateral no desktop, gaveta e chips no mobile), ordenação, "carregar mais", sugestões e histórico.
- Produto: carrinho via rotas do Next, salvar, compartilhar, opções de frete, peça vendida e "Avise-me", lightbox.
- Compra: carrinho identificado por cookie `httpOnly`; compra direta em carrinho separado com cookie `sebo_compra_direta`, preservando o carrinho original; cotação de frete por vendedor; preço, cupom e totais calculados no servidor; campo de cupom controlado por `promocoesAtivas`; meios de pagamento da cotação com Pix padrão; frete de uma opção sem seletor; pedido Pix demonstrativo, expiração local e contagem recalculada ao voltar à aba; regeneração e pausa de consulta em aba oculta; boleto demonstrativo e PDF; cartão bloqueado no servidor com `409 gateway-indisponivel`, sem coleta de PAN/CVV; duas lojas no mesmo pedido; duplo envio idempotente; item removido tratado como conflito.
- Conta: sessão e cookie `httpOnly`, redirecionamento seguro, OTP (validação, expiração, reenvio e limite de tentativas), migração de dados legados, pedidos, salvos, alertas, CRUD de endereços e privacidade.
- PT-BR: rótulos dos componentes, moeda, fuso de São Paulo, links do rodapé e páginas públicas de Termos e Privacidade.
- Catálogo HTTP: mapeamento de produto/oferta/vendedor e regras, cálculo de preço, conversão de reais em centavos, estado reservado, chave publicável e `401` quando o segredo de revalidação está incorreto. Testes usam resposta local simulada; a API real ainda aguarda credenciais e catálogo/contrato de regras do Back.
- Acessibilidade (axe, WCAG 2.2 AA + boas práticas): 17 rotas em desktop e mobile, além de checkout direto cotado nos dois tamanhos; gaveta, popover, mega-menu e mini-carrinho. O ViaCEP é simulado nos testes.

## Acessibilidade
0 violações do axe nas 17 rotas em desktop e mobile, mais checkout direto cotado nos dois viewports (36 verificações). No Base UI, o guarda de foco interno (`aria-hidden-focus`) é falso positivo conhecido e fica desligado só no teste de estados abertos. A análise dos estados abertos aguarda 250 ms para não medir a transição da gaveta de filtros no meio do fade.

O script percorreu e capturou 26 estados em cada viewport de 375, 768 e 1440 px (78 capturas principais) em `docs/screenshots`, incluindo `/checkout/direto` e a confirmação da compra direta. Também gerou o fluxo em `docs/video/fluxo-de-compra.webm`. A rodada inclui conta, `/compra-protegida`, `/como-testamos`, `/ajuda`, `/termos`, `/privacidade`, carrinho, checkout e confirmação de pedido. O build ainda avisa que não encontrou valores de fallback da Mozilla Headline; a fonte principal carregou em 200 no Chromium.

## Desempenho (Lighthouse, perfil mobile com simulação de rede e CPU, com fotos)
| Rota | Perf | A11y | Boas práticas | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` | 96 | 100 | 100 | 100 | 2,8 s | 0 | 50 ms |
| `/c/placas-de-video` | 97 | 100 | 100 | 100 | 2,6 s | 0 | 70 ms |
| `/p/[slug]` | 100 | 100 | 100 | 100 | 1,3 s | 0 | 60 ms |
| `/carrinho` | 100 | 100 | 100 | 63* | 1,2 s | 0 | 30 ms |

\* SEO 63 no carrinho é intencional: a página é `noindex`.

**Meta do plano: LCP < 2,5 s. Home (2,8 s) e listagem (2,6 s) ficam um pouco acima no teste móvel simulado.** A imagem principal já tem `priority` e preload; o hero pesa 64 KB. Ao trocar as fotos ilustrativas por fotos reais, medir de novo e, se preciso, reduzir a dimensão do hero e usar `fetchPriority="high"` na primeira foto da listagem.

Conferência adicional do Chrome DevTools em 19/12/2026, build local em viewport móvel (375 × 812), CPU 4×, Slow 4G e cache ignorado. Este trace usa perfil diferente do Lighthouse acima e não é comparação direta: `/` LCP 2,66 s / CLS 0,01; `/c/placas-de-video` 2,19 s / CLS 0; `/p/samsung-980-500gb-0062` 2,30 s / CLS 0. Console sem avisos ou erros. As requisições do navegador ficaram no próprio Next; nenhuma chamada direta à API Medusa apareceu. A API real não foi verificada por falta de URL, chave e catálogo de homologação.

## Revisão de interface
Sem `<img>` sem dimensões, `transition: all`, `onPaste`, `user-scalable=no` ou `div` clicável. `impeccable detect --json --changed`: 0 achados. Zero `@radix-ui/*`.

Playwright CLI percorreu o login em 375 × 812 e autenticou no modo mock. O Chrome DevTools confirmou console sem erros; `GET /api/sessao` respondeu `200 {"usuario":null}` para visitante. Depois do login, o cookie `sebo_sessao` foi conferido como `HttpOnly`, `Secure` e `SameSite=Lax`; o `localStorage` continha apenas o carrinho e a flag de migração, sem dados pessoais.

No checkout #52/#24, Playwright CLI percorreu anúncio, compra direta e confirmação; as capturas cobrem 375, 768 e 1440 px. O Chrome DevTools confirmou console sem mensagens; requisições ficaram nas rotas locais do Next e no ViaCEP, sem tráfego de cartão/PAN/CVV nem chamadas diretas do navegador ao Medusa. Ao alternar a visibilidade no DevTools, a contagem exibida coincidiu com os segundos restantes calculados de `expiraEm`; o e2e também confirmou o recálculo ao voltar à aba e a pausa das consultas de status enquanto ela fica oculta. A integração contra API real não foi testada; contrato, cotação, pagamento e custódia aguardam os endpoints de Back listados abaixo.

## Mudanças do v2 verificadas
Fundo branco; logo oficial em SVG; Mozilla Headline nos títulos; botões e campos com raio pequeno; card com foto; filtros laterais; textos profissionais; removidos faixa rolante, toupeira ilustrada, animações decorativas, blocos de cor saturada e a página `/design-system`.

## Pendências conhecidas
- Fotos: as 61 do Unsplash são ilustrativas da categoria. Antes do lançamento, trocar por fotos reais de cada peça. Categorias com poucas fotos (armazenamento 3, fontes 2, headsets 2, webcams 1) repetem imagem.
- Rotas de produto ou categoria inexistentes mostram a página de "não encontrada" com status 200 (limitação do Cache Components do Next 16).
- Textos legais e canal de atendimento dependem do cliente; o endpoint de regras e o fluxo real de custódia/contestação aguardam Back #36 e #15. A integração HTTP continua sem validação contra API real por falta de credenciais e catálogo de homologação.
- #52/#24: carrinho, compra direta, cotação, criação de pedido, Pix, boleto e pedidos da conta usam contrato e mock locais; endpoints de cotação/checkout/pagamento e compatibilidade de carrinho aguardam Back #40–44, #7 e #8. Cartão permanece indisponível até existir gateway seguro. Custódia, confirmação de recebimento e contestação aguardam validação do Back #6 e das rotas de checkout/pagamento. Nenhuma integração real foi declarada.
