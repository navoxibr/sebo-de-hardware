# Relatório de qualidade (v3, "Balcão técnico")

O Lighthouse abaixo foi medido em 18/12/2026 sobre o build de produção (`next build` + `next start`), Chromium headless. Build, lint, typecheck, e2e e capturas foram atualizados em 20/12/2026; a rodada completa após o card #28 passou com 133/133 testes.

## Testes automatizados
`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e` passaram; 118/118 testes na rodada final após o card #25.
- Navegação, mega-menu, 404, compra protegida, redirecionamento permanente da rota antiga e páginas de confiança; sem rolagem horizontal no mobile.
- Busca, filtros pela URL (coluna lateral no desktop, gaveta e chips no mobile), ordenação, "carregar mais", sugestões e histórico.
- Produto: carrinho via rotas do Next, salvar, compartilhar, opções de frete, peça vendida e "Avise-me", lightbox.
- Compra: carrinho identificado por cookie `httpOnly`; migração do legado; cotação de frete por vendedor; preço, cupom e totais calculados no servidor; validação, CPF, CEP e cupom; pedido Pix demonstrativo, expiração, regeneração e pausa de consulta em aba oculta; boleto demonstrativo e PDF; cartão bloqueado no servidor com `409 gateway-indisponivel`, sem coleta de PAN/CVV; duas lojas no mesmo pedido; duplo envio idempotente; item removido tratado como conflito.
- Conta: sessão e cookie `httpOnly`, redirecionamento seguro, OTP (validação, expiração, reenvio e limite de tentativas), migração de dados legados, pedidos, salvos, alertas, CRUD de endereços e privacidade.
- Pedidos: histórico de estados com fallback neutro, rastreio HTTPS, confirmação com consequência explícita, prazo de contestação, upload mock com progresso e limites, remoção de arquivo e abertura de disputa no mock.
- Vendas: acesso negado sem modo vendedor, lista por prazo de postagem, estados pago/postado/atrasado/cancelado/em disputa/concluído, três fotos obrigatórias, custódia e prazo de 7 dias; endereço só após pagamento e contrato da resposta sem ID interno do vendedor.
- Equipe (#58): sessão assinada separada da conta, bloqueio de páginas e mutações sem sessão, `noindex`/`robots.txt`, moderação com motivo e ator, denúncias, reembolsos integral/parcial/sem reembolso e edição versionada de regras/cupons com valores antes/depois. Reembolso acima do retido retorna `422` no mock; não houve API real.
- Equipe (#28): seis tipos de indício com explicação, filtros e revisão; fila de 75 tickets paginada em seis, filtros por estado/responsável/disputa, mensagens de e-mail como texto e atualização de ticket a partir da disputa. Moderador, Suporte e Admin compartilham uma matriz de permissões aplicada ao menu, páginas e rotas. Os 11 testes específicos passaram; suíte completa 133/133. Em Chrome DevTools, acesso direto de Suporte a `/admin/riscos` redirecionou para `/admin/sem-permissao`; `/api/equipe/riscos` respondeu 403 e `/api/equipe/tickets` 200 (75 no total, 6 por página). A fila ficou sem mensagens no console; trace local registrou LCP 117 ms e CLS 0,00 a 1× CPU, sem throttling. A API real não foi chamada.
- PT-BR: rótulos dos componentes, moeda, fuso de São Paulo, links do rodapé e páginas públicas de Termos e Privacidade.
- Catálogo HTTP: mapeamento de produto/oferta/vendedor e regras, cálculo de preço, conversão de reais em centavos, estado reservado, chave publicável e `401` quando o segredo de revalidação está incorreto. Testes usam resposta local simulada; a API real ainda aguarda credenciais e catálogo/contrato de regras do Back.
- Acessibilidade (axe, WCAG 2.2 AA + boas práticas): 17 rotas públicas e 9 rotas/estados da conta em desktop e mobile; gaveta, popover, mega-menu e mini-carrinho. O ViaCEP é simulado nos testes.

## Acessibilidade
0 violações do axe nas 29 rotas/estados em desktop e mobile (58 verificações) na rodada final do card #26. No Base UI, o guarda de foco interno (`aria-hidden-focus`) é falso positivo conhecido e fica desligado só no teste de estados abertos. A análise dos estados abertos aguarda 250 ms para não medir a transição da gaveta de filtros no meio do fade.

No card #58, 0 violações do axe e nenhum overflow horizontal nas sete rotas principais do painel em 375, 768 e 1440 px (21 verificações de rota/viewport).

No card #28, 0 violações do axe e nenhum overflow horizontal nas nove rotas principais do painel em 375, 768 e 1440 px (27 verificações de rota/viewport). As capturas de riscos e tickets estão em `docs/screenshots/admin-{riscos,tickets}-{375,768,1440}.png`.

As capturas anteriores incluem 27 estados em cada viewport de 375, 768 e 1440 px (81 capturas principais) e o vídeo em `docs/video/fluxo-de-compra.webm`. O card #26 acrescenta capturas focadas de formulário, revisão, status, repasse e ajuda nos mesmos viewports, detalhadas abaixo. O build ainda avisa que não encontrou valores de fallback da Mozilla Headline; a fonte principal carregou em 200 no Chromium.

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
Sem `<img>` sem dimensões, `transition: all`, `onPaste`, `user-scalable=no` ou `div` clicável. `impeccable detect` sobre todo o código (exceto `components/ui`): 0 achados. Zero `@radix-ui/*`.

Playwright CLI percorreu o login em 375 × 812 e autenticou no modo mock. O Chrome DevTools confirmou console sem erros; `GET /api/sessao` respondeu `200 {"usuario":null}` para visitante. Depois do login, o cookie `sebo_sessao` foi conferido como `HttpOnly`, `Secure` e `SameSite=Lax`; o `localStorage` continha apenas o carrinho e a flag de migração, sem dados pessoais.

No checkout #52, Playwright CLI percorreu carrinho e checkout em 375, 768 e 1440 px. O Chrome DevTools confirmou console sem mensagens; requisições ficaram nas rotas locais do Next e no ViaCEP, sem tráfego de cartão/PAN/CVV nem chamadas diretas do navegador ao Medusa. O teste e2e confirmou que a consulta do estado do Pix pausa com a página oculta e encerra quando pago. A integração contra API real não foi testada; contrato, cotação e pedido dependem dos endpoints de Back listados abaixo.

No card #54, Playwright CLI percorreu `/conta/pedidos`, `/conta/pedidos/[id]` e `/conta/pedidos/[id]/disputa` em 375, 768 e 1440 px e atualizou as capturas correspondentes. No Chrome DevTools em 375 × 812, o console ficou limpo; `GET /api/conta/pedidos` respondeu 200. A árvore de acessibilidade expõe cada evento da timeline como estado, data e motivo em ordem, antes do rastreio e das ações. O upload interrompido e a nova tentativa passaram no Playwright E2E; o seletor de arquivo do DevTools recusou o caminho local por estar fora das raízes configuradas pela ferramenta.

No card #25, Playwright CLI percorreu `/conta/vendas` e `/conta/vendas/venda-4102` em 375, 768 e 1440 px. Capturas: `minhas-vendas-lista-{375,768,1440}.png` e `minhas-vendas-detalhe-{375,768,1440}.png`. Em `375 × 812`, Chrome DevTools encontrou console sem mensagens; as rotas locais de vendas responderam 200. Antes do pagamento, a resposta e o HTML não continham endereço, `vendedorId` ou botão de impressão. Na venda paga, o endereço apareceu e o botão acionou `window.print` (interceptado na conferência); as requisições ficaram no Next local e nos assets. Isso não valida integração com API real.

Para #25, `web-design-guidelines` revisou a lista, o detalhe, a navegação da conta e as regras de impressão. Os estados usam headings, lista, labels e foco visível; não houve rolagem horizontal em 375, 768 ou 1440 px e o axe não apontou violações. `impeccable` orientou o passe manual de layout e hardening com `DESIGN.md` e as capturas existentes; o CLI `impeccable detect` não está instalado neste workspace, então nenhum resultado automatizado foi alegado.

No card #58, Playwright CLI capturou fila, detalhe de disputa e regras em 375, 768 e 1440 px (`docs/screenshots/admin-{fila,disputa,regras}-{375,768,1440}.png`). O Chrome DevTools encontrou console limpo após autenticar, `noindex, nofollow`, largura de documento igual à viewport em 1440 px e requisições apenas às rotas locais do Next. O login de teste respondeu `200` e definiu cookie `HttpOnly`, `Secure` e `SameSite=Strict`, ausente de `document.cookie`; em contexto sem sessão, leitura e decisão de moderação responderam `401`. As duas mensagens de console durante essa verificação vieram das respostas 401 solicitadas de propósito.

As skills do card #58: `frontend-design` manteve cabeçalho e navegação próprios para a equipe, usando os tokens existentes; `image-to-code` gerou a referência ilustrativa que foi conferida e ligada no `DESIGN.md`; `impeccable` fez o passe manual de direção e operação, porque a CLI não está disponível; `shadcn` confirmou o uso das primitivas Base UI já instaladas, sem instalar componente; `migrate-radix-to-base` conferiu que não há import novo de Radix; `emil-design-eng` manteve foco, hover e confirmação discretos; `web-design-guidelines` guiou a revisão de hierarquia, formulários, responsividade e acessibilidade; `webapp-testing` cobriu os fluxos E2E; `playwright-cli` percorreu as telas e salvou as nove capturas; `chrome-devtools` verificou console, rede, cookie e dimensões.

## Mudanças do v2 verificadas
Fundo branco; logo oficial em SVG; Mozilla Headline nos títulos; botões e campos com raio pequeno; card com foto; filtros laterais; textos profissionais; removidos faixa rolante, toupeira ilustrada, animações decorativas, blocos de cor saturada e a página `/design-system`.

## Pendências conhecidas
- Fotos: as 61 do Unsplash são ilustrativas da categoria. Antes do lançamento, trocar por fotos reais de cada peça. Categorias com poucas fotos (armazenamento 3, fontes 2, headsets 2, webcams 1) repetem imagem.
- Rotas de produto ou categoria inexistentes mostram a página de "não encontrada" com status 200 (limitação do Cache Components do Next 16).
- Textos legais e canal de atendimento dependem do cliente; o endpoint de regras e o fluxo real de custódia/contestação aguardam Back #36 e #15. A integração HTTP continua sem validação contra API real por falta de credenciais e catálogo de homologação.
- #52: carrinho, cotação, criação de pedido, Pix, boleto e pedidos da conta usam contrato e mock locais; endpoints de cotação/checkout/pagamento e compatibilidade de carrinho aguardam Back #40–44, #7 e #8. Cartão permanece indisponível até existir gateway seguro. Nenhuma integração real foi declarada.
- #54: `GET /store/order-groups` e `GET /store/order-groups/:id` existem em `origin/dev` e restringem a leitura ao cliente autenticado, mas a resposta atual não traz timeline, rastreio, prazo de contestação ou autorização para receber/disputar. O endpoint de shipment do vendedor aceita tracking, mas a resposta do comprador não o expõe. Consulta completa, custódia, regras e disputa aguardam Back #6/#7/#8/#15/#45/#47. O mock valida autorização, estado e prazo; upload local simula progresso e guarda apenas metadados. API real não testada.

- Card #18: CPF, alternância para modo vendedor na mesma conta, KYC pendente/em análise/aprovado/reprovado, bloqueios de publicar/sacar e upload com validação de tipo e limite. Os testes consolidados da rodada do card #25 passaram; a integração continua aguardando Back #1/#38 e não foi testada na API real.
- Card #25: área de vendas, custódia, PII só após pagamento, três fotos antes da postagem e etiqueta local conferidos nos 118 e2e, 52 varreduras axe e seis capturas. A API de vendas do seller, fotos persistidas, shipment e etiqueta de transportadora aguardam Back #46; custódia/entrega/disputa aguardam Back #6/#8. API real não testada.
- Card #26: formulário e revisão de disputa, os cinco motivos, requisitos de evidência, validação de assinatura, resultados e bloqueio de repasse cobertos na suíte final com 122 e2e; axe sem violações em 29 rotas/estados × desktop/mobile (58 verificações). Capturas de formulário, revisão, estados da disputa, repasse e ajuda em 375/768/1440 px. Em Chrome DevTools, Slow 3G + CPU 4× e MP4 de 16 MB em memória: remover durante envio cancelou o POST (`net::ERR_ABORTED`) e limpou o estado de progresso. O seletor de arquivo do DevTools recusou o arquivo local por limite de raiz; E2E cobriu upload, falha e nova tentativa. Sem endpoint de disputa no snapshot do Back `origin/dev`; contrato e mock não são integração real. Impeccable CLI indisponível; revisão manual de `shape`/`harden` registrada.
- Card #58: painel de equipe, sessão assinada, moderação, denúncias, disputas e regras/cupons passaram em 8 testes próprios e na suíte completa 130/130. Axe sem violações e sem overflow em sete rotas × 375/768/1440 px; nove capturas em `docs/screenshots/admin-{fila,disputa,regras}-{375,768,1440}.png`. O mock é volátil e nenhuma rota do Back foi chamada. A sessão configurável de demonstração não substitui identidade de equipe, MFA, revogação ou auditoria durável do Back #48. Os contratos pendentes estão em `docs/CONTRATO-API.md`.
