# Relatório de qualidade (v2, "Balcão técnico")

O Lighthouse abaixo foi medido em 18/12/2026 sobre o build de produção (`next build` + `next start`), Chromium headless. Build, lint, typecheck, e2e e capturas foram atualizados em 20/12/2026.

## Testes automatizados
`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e` passaram em 20/12/2026. A suíte Playwright completa passou com 159 testes.

## Testes automatizados
`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e` passaram em 20/12/2026. A suíte Playwright completa passou com 130 testes.
`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e` passaram em 20/12/2026. A suíte Playwright completa passou com 114 testes.
O Lighthouse abaixo foi medido em 18/12/2026 sobre o build de produção (`next build` + `next start`), Chromium headless. Build, lint, typecheck, e2e e capturas de checkout foram atualizados em 20/12/2026.

## Testes automatizados
`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e` passaram; 118/118 testes na rodada final após o card #25.
`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e` passaram; 106/106 testes na rodada final após o card #54.
`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e` passaram; 103/103 testes na rodada final do card #24.
- Navegação, mega-menu, 404, compra protegida, redirecionamento permanente da rota antiga e páginas de confiança; sem rolagem horizontal no mobile.
- Busca, filtros pela URL (coluna lateral no desktop, gaveta e chips no mobile), ordenação, "carregar mais", sugestões e histórico.
- Produto: carrinho via rotas do Next, salvar, compartilhar, opções de frete, peça vendida e "Avise-me", lightbox.
- Compra: carrinho identificado por cookie `httpOnly`; compra direta em carrinho separado com cookie `sebo_compra_direta`, preservando o carrinho original; cotação de frete por vendedor; preço, cupom e totais calculados no servidor; campo de cupom controlado por `promocoesAtivas`; meios de pagamento da cotação com Pix padrão; frete de uma opção sem seletor; pedido Pix demonstrativo, expiração local e contagem recalculada ao voltar à aba; regeneração e pausa de consulta em aba oculta; boleto demonstrativo e PDF; cartão bloqueado no servidor com `409 gateway-indisponivel`, sem coleta de PAN/CVV; duas lojas no mesmo pedido; duplo envio idempotente; item removido tratado como conflito.
- Conta: sessão e cookie `httpOnly`, redirecionamento seguro, OTP (validação, expiração, reenvio e limite de tentativas), migração de dados legados, pedidos, salvos, alertas, CRUD de endereços e privacidade.
- Pedidos: histórico de estados com fallback neutro, rastreio HTTPS, confirmação com consequência explícita, prazo de contestação, upload mock com progresso e limites, remoção de arquivo e abertura de disputa no mock.
- Vendas: acesso negado sem modo vendedor, lista por prazo de postagem, estados pago/postado/atrasado/cancelado/em disputa/concluído, três fotos obrigatórias, custódia e prazo de 7 dias; endereço só após pagamento e contrato da resposta sem ID interno do vendedor.
- PT-BR: rótulos dos componentes, moeda, fuso de São Paulo, links do rodapé e páginas públicas de Termos e Privacidade.
- Catálogo HTTP: mapeamento de produto/oferta/vendedor e regras, cálculo de preço, conversão de reais em centavos, estado reservado, chave publicável e `401` quando o segredo de revalidação está incorreto. Testes usam resposta local simulada; a API real ainda aguarda credenciais e catálogo/contrato de regras do Back.
- Acessibilidade (axe, WCAG 2.2 AA + boas práticas): 17 rotas públicas e 9 rotas/estados da conta em desktop e mobile; gaveta, popover, mega-menu e mini-carrinho. O ViaCEP é simulado nos testes.

## Acessibilidade
0 violações do axe nas 29 rotas/estados em desktop e mobile (58 verificações) na rodada final do card #26. No Base UI, o guarda de foco interno (`aria-hidden-focus`) é falso positivo conhecido e fica desligado só no teste de estados abertos. A análise dos estados abertos aguarda 250 ms para não medir a transição da gaveta de filtros no meio do fade.

As capturas anteriores incluem 27 estados em cada viewport de 375, 768 e 1440 px (81 capturas principais) e o vídeo em `docs/video/fluxo-de-compra.webm`. O card #26 acrescenta capturas focadas de formulário, revisão, status, repasse e ajuda nos mesmos viewports, detalhadas abaixo. O build ainda avisa que não encontrou valores de fallback da Mozilla Headline; a fonte principal carregou em 200 no Chromium.
O script percorreu e capturou 27 estados em cada viewport de 375, 768 e 1440 px (81 capturas principais) em `docs/screenshots`, e gerou o fluxo em `docs/video/fluxo-de-compra.webm`. A rodada inclui conta, lista e detalhe dos pedidos, abertura de disputa, `/compra-protegida`, `/como-testamos`, `/ajuda`, `/termos`, `/privacidade`, carrinho, checkout e confirmação de pedido. O build ainda avisa que não encontrou valores de fallback da Mozilla Headline; a fonte principal carregou em 200 no Chromium.
- Acessibilidade (axe, WCAG 2.2 AA + boas práticas): 17 rotas em desktop e mobile, além de checkout direto cotado nos dois tamanhos; gaveta, popover, mega-menu e mini-carrinho. O ViaCEP é simulado nos testes.

## Acessibilidade
0 violações do axe nas 17 rotas em desktop e mobile, mais checkout direto cotado nos dois viewports (36 verificações). No Base UI, o guarda de foco interno (`aria-hidden-focus`) é falso positivo conhecido e fica desligado só no teste de estados abertos. A análise dos estados abertos aguarda 250 ms para não medir a transição da gaveta de filtros no meio do fade.

O script percorreu e capturou 26 estados em cada viewport de 375, 768 e 1440 px (78 capturas principais) em `docs/screenshots`, incluindo `/checkout/direto` e a confirmação da compra direta. Também gerou o fluxo em `docs/video/fluxo-de-compra.webm`. A rodada inclui conta, `/compra-protegida`, `/como-testamos`, `/ajuda`, `/termos`, `/privacidade`, carrinho, checkout e confirmação de pedido. O build ainda avisa que não encontrou valores de fallback da Mozilla Headline; a fonte principal carregou em 200 no Chromium.
O script percorreu e capturou 24 estados em cada viewport de 375, 768 e 1440 px (72 capturas principais) em `docs/screenshots`, e gerou o fluxo em `docs/video/fluxo-de-compra.webm`. A rodada inclui conta, `/compra-protegida`, `/como-testamos`, `/ajuda`, `/termos`, `/privacidade`, carrinho, checkout e confirmação de pedido. O build ainda avisa que não encontrou valores de fallback da Mozilla Headline; a fonte principal carregou em 200 no Chromium.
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
- Vender: rascunho retomado, sete etapas e URL, validação por etapa, limite/ordem/alt/remoção de fotos, fotos locais quando o upload não existe, prévia compartilhada, bloqueio por identidade, publicação desligada por padrão e estados de revisão/publicação simulados.
- Card #22: busca e seleção de modelo master, pedido mock de inclusão, declaração de condição e histórico, GPU-Z/BIOS/cronômetro com alerta não bloqueante, quatro fotos, serial e piso separados do rascunho, e lista de anúncios de demonstração sem persistência. A conta mock e os percentuais não substituem contrato/API do Back.
- Card #56: lista de anúncios com filtros e ações permitidas pela API, edição que reaproveita o wizard sem publicar, pausa com desfazer, encerramento confirmado e estados reservados/vendidos bloqueados. A carteira mostra saldos e extrato paginado do mock, com lançamento retido por disputa; não apresenta chave Pix ou saque antes do card #27. O modo HTTP responde com pendência explícita para anúncios e carteira.
- Catálogo HTTP: mapeamento de produto/oferta/vendedor e regras, cálculo de preço, conversão de reais em centavos, estado reservado, chave publicável e `401` quando o segredo de revalidação está incorreto. Testes usam resposta local simulada; a API real ainda aguarda credenciais e catálogo/contrato de regras do Back.
- Acessibilidade (axe, WCAG 2.2 AA + boas práticas): 21 rotas públicas em desktop e mobile, 12 rotas da conta e 2 estados de pedido autenticados em desktop e mobile, além de estados abertos (gaveta de filtros, popover de condição, mega-menu, mini-carrinho, menus de anúncio e diálogos). O ViaCEP é simulado nos testes.

## Acessibilidade
0 violações do axe nas 42 combinações de rota pública e viewport, em `/conta/anuncios` no desktop e nos cinco estados abertos acima. No Base UI, o guarda de foco interno (`aria-hidden-focus`) é falso positivo conhecido e fica desligado só no teste de estados abertos. A análise dos estados abertos aguarda 250 ms para não medir a transição da gaveta de filtros no meio do fade.

As capturas responsivas em `docs/screenshots` incluem login, KYC, conta, `/conta/anuncios`, `/compra-protegida`, `/como-testamos`, `/ajuda`, `/p/[slug]` disponível e vendido (`produto-vendedor-*`, `produto-vendido-vendedor-*`), `/termos`, `/privacidade`, `/vender` e `/vender/anunciar` em 375, 768 e 1440 px. O build ainda avisa que não encontrou valores de fallback da Mozilla Headline; a fonte principal carregou em 200 no Chromium.
- Acessibilidade (axe, WCAG 2.2 AA + boas práticas): 19 rotas públicas e 7 rotas autenticadas de conta em desktop e mobile, mais seis estados abertos, incluindo prévia do produto e diálogo de denúncia. O ViaCEP é simulado nos testes.
- Página de modelo: ficha, preço de referência por condição e amostras, histórico de seis meses com tabela equivalente, filtro e ordenação de anúncios, links de volta à unidade.
- Perfil público (`/vendedor/[apelido]`): anúncios ativos com `CardProduto`, avaliações paginadas, reputações independentes de vendedor e comprador, estado sem avaliações sem nota zero, perfis suspenso/inexistente, formulário de pedido elegível somente no mock e sanitização de e-mail, CPF e endereço.
- Checkout: validação, CPF, CEP, cupom, Pix, cartão inválido e válido, peça vendida no carrinho.
- Conta: sessão e cookie `httpOnly`, redirecionamento seguro, OTP (validação, expiração, reenvio e limite de tentativas), migração de dados legados, pedidos, salvos, alertas, CRUD de endereços e privacidade; KYC com CPF inválido/repetido, modo vendedor na mesma conta, quatro status, bloqueio de publicar/sacar, arquivo acima do limite, envio válido e rejeição do upload.
- PT-BR: rótulos dos componentes, moeda, fuso de São Paulo, links do rodapé e páginas públicas de Termos e Privacidade.
- Catálogo HTTP: mapeamento de produto/oferta/vendedor e regras, cálculo de preço, conversão de reais em centavos, estado reservado, chave publicável e `401` quando o segredo de revalidação está incorreto. Testes usam resposta local simulada; a API real ainda aguarda credenciais e catálogo/contrato de regras do Back.
- Acessibilidade (axe, WCAG 2.2 AA + boas práticas): 18 rotas em desktop e mobile, mais estados abertos (gaveta, popover, mega-menu, mini-carrinho e diálogo de denúncia). O ViaCEP é simulado nos testes.

## Acessibilidade
0 violações do axe nas 18 rotas e estados acima. No Base UI, o guarda de foco interno (`aria-hidden-focus`) é falso positivo conhecido e fica desligado só no teste de estados abertos. A análise dos estados abertos aguarda 250 ms para não medir a transição da gaveta de filtros no meio do fade.

As capturas responsivas em `docs/screenshots` incluem login, KYC, conta, `/compra-protegida`, `/como-testamos`, `/ajuda`, `/p/[slug]` disponível e vendido (`produto-vendedor-*`, `produto-vendido-vendedor-*`), `/termos`, `/privacidade`, `/vender` e `/vender/anunciar` em 375, 768 e 1440 px. O build ainda avisa que não encontrou valores de fallback da Mozilla Headline; a fonte principal carregou em 200 no Chromium.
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

No KYC, o Chrome DevTools confirmou viewport 375 × 812, CPU 4× e Slow 4G; a página não teve overflow horizontal nem mensagens no console. O navegador só chamou as rotas locais do Next para verificação; Cache Storage estava vazio e o localStorage não continha CPF, e-mail nem nome de arquivo. O carregamento de arquivo pelo DevTools foi bloqueado pela restrição de raiz de arquivos da ferramenta; envio válido e falha HTTP foram exercitados pelos testes Playwright em `tests/e2e/verificacao.spec.ts`.
Para o card #30, Chrome DevTools abriu `/vendedor/nanda.garimpa`: console sem erros/avisos, uma única região `main`, sem rolagem horizontal e sem padrões de e-mail, CPF ou endereço no HTML renderizado. As 50 requisições foram para o Next local (página, assets e prefetch); nenhuma chamada direta à API Medusa apareceu. A API real continua sem validação.

No cadastro de anúncio, o Chrome DevTools mediu 375 × 812, CPU 4× e Fast 4G, com quatro fotos JPEG de 4 MiB selecionadas. As quatro chamadas locais de `/api/anuncios/fotos` responderam `200` e levaram cerca de 25 s cada no perfil simulado (aproximadamente 100 s no total, em sequência); a interface concluiu o rascunho em IndexedDB. A leitura do heap JS foi 16,1 MB antes e 11,1 MB depois; ela não inclui a memória nativa dos arquivos e os valores variaram durante a gravação. Console sem avisos ou erros. O trace marcou CLS 0,043, causado pelo deslocamento do rodapé ao carregar o rascunho, abaixo do limite de 0,1. O teste usou arquivos JPEG gerados localmente a partir de uma foto de produto e o endpoint mock; o upload real aguarda o contrato do Back. Em modo HTTP, sem o serviço, os arquivos permanecem no navegador e não são enviados.

## Revisão de interface
Sem `<img>` sem dimensões, `transition: all`, `onPaste`, `user-scalable=no` ou `div` clicável. `impeccable detect --json --changed`: 0 achados. Nenhuma referência `@radix-ui/*` em código do app, componentes, libs ou testes.

Playwright CLI percorreu o login em 375 × 812 e autenticou no modo mock. O Chrome DevTools confirmou console sem erros; `GET /api/sessao` respondeu `200 {"usuario":null}` para visitante. Depois do login, o cookie `sebo_sessao` foi conferido como `HttpOnly`, `Secure` e `SameSite=Lax`; o `localStorage` continha apenas o carrinho e a flag de migração, sem dados pessoais.

Sem `<img>` sem dimensões, `transition: all`, `onPaste`, `user-scalable=no` ou `div` clicável. `impeccable detect --json --changed`: 0 achados. Zero `@radix-ui/*`.

Playwright CLI percorreu o login em 375 × 812 e autenticou no modo mock. O Chrome DevTools confirmou console sem erros; `GET /api/sessao` respondeu `200 {"usuario":null}` para visitante. Depois do login, o cookie `sebo_sessao` foi conferido como `HttpOnly`, `Secure` e `SameSite=Lax`; o `localStorage` continha apenas o carrinho e a flag de migração, sem dados pessoais.

No checkout #52/#24, Playwright CLI percorreu anúncio, compra direta e confirmação; as capturas cobrem 375, 768 e 1440 px. O Chrome DevTools confirmou console sem mensagens; requisições ficaram nas rotas locais do Next e no ViaCEP, sem tráfego de cartão/PAN/CVV nem chamadas diretas do navegador ao Medusa. Ao alternar a visibilidade no DevTools, a contagem exibida coincidiu com os segundos restantes calculados de `expiraEm`; o e2e também confirmou o recálculo ao voltar à aba e a pausa das consultas de status enquanto ela fica oculta. A integração contra API real não foi testada; contrato, cotação, pagamento e custódia aguardam os endpoints de Back listados abaixo.

No card #54, Playwright CLI percorreu `/conta/pedidos`, `/conta/pedidos/[id]` e `/conta/pedidos/[id]/disputa` em 375, 768 e 1440 px e atualizou as capturas correspondentes. No Chrome DevTools em 375 × 812, o console ficou limpo; `GET /api/conta/pedidos` respondeu 200. A árvore de acessibilidade expõe cada evento da timeline como estado, data e motivo em ordem, antes do rastreio e das ações. O upload interrompido e a nova tentativa passaram no Playwright E2E; o seletor de arquivo do DevTools recusou o caminho local por estar fora das raízes configuradas pela ferramenta.

No card #25, Playwright CLI percorreu `/conta/vendas` e `/conta/vendas/venda-4102` em 375, 768 e 1440 px. Capturas: `minhas-vendas-lista-{375,768,1440}.png` e `minhas-vendas-detalhe-{375,768,1440}.png`. Em `375 × 812`, Chrome DevTools encontrou console sem mensagens; as rotas locais de vendas responderam 200. Antes do pagamento, a resposta e o HTML não continham endereço, `vendedorId` ou botão de impressão. Na venda paga, o endereço apareceu e o botão acionou `window.print` (interceptado na conferência); as requisições ficaram no Next local e nos assets. Isso não valida integração com API real.

Para #25, `web-design-guidelines` revisou a lista, o detalhe, a navegação da conta e as regras de impressão. Os estados usam headings, lista, labels e foco visível; não houve rolagem horizontal em 375, 768 ou 1440 px e o axe não apontou violações. `impeccable` orientou o passe manual de layout e hardening com `DESIGN.md` e as capturas existentes; o CLI `impeccable detect` não está instalado neste workspace, então nenhum resultado automatizado foi alegado.

## Mudanças do v2 verificadas
Fundo branco; logo oficial em SVG; Mozilla Headline nos títulos; botões e campos com raio pequeno; card com foto; filtros laterais; textos profissionais; removidos faixa rolante, toupeira ilustrada, animações decorativas, blocos de cor saturada e a página `/design-system`.

## Pendências conhecidas
- Fotos: as 61 do Unsplash são ilustrativas da categoria. Antes do lançamento, trocar por fotos reais de cada peça. Categorias com poucas fotos (armazenamento 3, fontes 2, headsets 2, webcams 1) repetem imagem.
- Rotas de produto ou categoria inexistentes mostram a página de "não encontrada" com status 200 (limitação do Cache Components do Next 16).
- Textos legais e canal de atendimento dependem do cliente; o endpoint de regras e o fluxo real de custódia/contestação aguardam Back #36 e #15. Cidade/UF e data de conta do vendedor aguardam perfil público no Back (#35 e #48). O endpoint de denúncia aguarda Back #12 e #48; o modo mock não persiste relatos. A integração HTTP continua sem validação contra API real por falta de credenciais e catálogo de homologação.

- Textos legais e canal de atendimento dependem do cliente; o endpoint de regras e o fluxo real de custódia/contestação aguardam Back #36 e #15. A integração HTTP continua sem validação contra API real por falta de credenciais e catálogo de homologação.
- #52/#24: carrinho, compra direta, cotação, criação de pedido, Pix, boleto e pedidos da conta usam contrato e mock locais; endpoints de cotação/checkout/pagamento e compatibilidade de carrinho aguardam Back #40–44, #7 e #8. Cartão permanece indisponível até existir gateway seguro. Custódia, confirmação de recebimento e contestação aguardam validação do Back #6 e das rotas de checkout/pagamento. Nenhuma integração real foi declarada.
- #52: carrinho, cotação, criação de pedido, Pix, boleto e pedidos da conta usam contrato e mock locais; endpoints de cotação/checkout/pagamento e compatibilidade de carrinho aguardam Back #40–44, #7 e #8. Cartão permanece indisponível até existir gateway seguro. Nenhuma integração real foi declarada.
- #54: `GET /store/order-groups` e `GET /store/order-groups/:id` existem em `origin/dev` e restringem a leitura ao cliente autenticado, mas a resposta atual não traz timeline, rastreio, prazo de contestação ou autorização para receber/disputar. O endpoint de shipment do vendedor aceita tracking, mas a resposta do comprador não o expõe. Consulta completa, custódia, regras e disputa aguardam Back #6/#7/#8/#15/#45/#47. O mock valida autorização, estado e prazo; upload local simula progresso e guarda apenas metadados. API real não testada.

- Card #18: CPF, alternância para modo vendedor na mesma conta, KYC pendente/em análise/aprovado/reprovado, bloqueios de publicar/sacar e upload com validação de tipo e limite. Os testes consolidados da rodada do card #25 passaram; a integração continua aguardando Back #1/#38 e não foi testada na API real.
- Card #25: área de vendas, custódia, PII só após pagamento, três fotos antes da postagem e etiqueta local conferidos nos 118 e2e, 52 varreduras axe e seis capturas. A API de vendas do seller, fotos persistidas, shipment e etiqueta de transportadora aguardam Back #46; custódia/entrega/disputa aguardam Back #6/#8. API real não testada.
- Card #26: formulário e revisão de disputa, os cinco motivos, requisitos de evidência, validação de assinatura, resultados e bloqueio de repasse cobertos na suíte final com 122 e2e; axe sem violações em 29 rotas/estados × desktop/mobile (58 verificações). Capturas de formulário, revisão, estados da disputa, repasse e ajuda em 375/768/1440 px. Em Chrome DevTools, Slow 3G + CPU 4× e MP4 de 16 MB em memória: remover durante envio cancelou o POST (`net::ERR_ABORTED`) e limpou o estado de progresso. O seletor de arquivo do DevTools recusou o arquivo local por limite de raiz; E2E cobriu upload, falha e nova tentativa. Sem endpoint de disputa no snapshot do Back `origin/dev`; contrato e mock não são integração real. Impeccable CLI indisponível; revisão manual de `shape`/`harden` registrada.
- Textos legais e canal de atendimento dependem do cliente; o endpoint de regras e o fluxo real de custódia/contestação aguardam Back #36 e #15. Cidade/UF e data de conta do vendedor aguardam perfil público no Back (#35 e #48). O endpoint de denúncia aguarda Back #12 e #48; o modo mock não persiste relatos. A integração HTTP continua sem validação contra API real por falta de credenciais e catálogo de homologação.

## Card #19 — home e busca de GPUs

`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e`: 89 testes passaram. Os testes cobrem atalhos baseados em anúncios disponíveis, sugestões de modelo, facetas Modelo/Série/VRAM, URL antiga de memória e navegação voltar.

Capturas atualizadas para `/`, `/c/placas-de-video` e `/busca?q=rtx` em 375, 768 e 1440 px. A revisão axe das duas páginas de busca e home passou em desktop e mobile; os controles do carrossel mantêm pausa e movimento reduzido.

Chrome DevTools, viewport 375 × 812, CPU 4×, Slow 4G e cache limpo: home LCP 1,22 s / CLS 0; categoria LCP 1,18 s / CLS 0; busca LCP 1,12 s / CLS 0. Console sem erros ou avisos. Medições locais do build de produção; API real não testada.

As skills `frontend-design`, `impeccable`, `image-to-code`, `shadcn`, `migrate-radix-to-base`, `emil-design-eng`, `web-design-guidelines`, `webapp-testing`, `playwright-cli` e `chrome-devtools` foram aplicadas. O detector Impeccable final retornou 0 achados. A versão instalada do CLI não oferece os subcomandos `layout` e `distill`; as duas revisões foram feitas manualmente conforme as referências lidas.

## Card #21 — anúncio e checador de compatibilidade

`pnpm lint`, `pnpm exec next typegen`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e`: **117 testes passaram**. A suíte cobre os estados compatível, incompatível, limite exato e dado ausente, campos e mensagens do checador, anúncio sem checador fora de GPU, detalhes de SSD/GPU, ausência de CTAs indisponíveis e axe desktop/mobile em 21 rotas mais o checador aberto. A primeira execução da suíte encontrou um servidor Next antigo que estava ocupando a porta 4700; após encerrar esse processo e iniciar o build atual, a suíte passou sem falhas (117/117). O build continua emitindo o aviso existente de fallback da Mozilla Headline.

Capturas do anúncio GPU e SSD em 375, 768 e 1440 px: [GPU 375](docs/screenshots/produto-gpu-375.png), [GPU 768](docs/screenshots/produto-gpu-768.png), [GPU 1440](docs/screenshots/produto-gpu-1440.png), [SSD 375](docs/screenshots/produto-ssd-375.png), [SSD 768](docs/screenshots/produto-ssd-768.png) e [SSD 1440](docs/screenshots/produto-ssd-1440.png). Capturas da aba Compatibilidade aberta: [375](docs/screenshots/checador-gpu-375.png), [768](docs/screenshots/checador-gpu-768.png) e [1440](docs/screenshots/checador-gpu-1440.png). A referência do card foi a interface real do anúncio; não havia uma tela separada para gerar prévia.

Chrome DevTools mediu contraste de **5,24:1** em “Confira os dados”, **5,16:1** em “Compatível” e **5,51:1** em “Não compatível”. Navegação por teclado: depois da aba Compatibilidade, o painel recebe foco e Tab leva ao campo “Potência da fonte (W)”. O viewport móvel de 375 px não pôde ser aplicado pelo Chrome DevTools porque o Chrome conectado impõe largura mínima de 500 px; axe passou em 375 px no Playwright e as capturas CLI foram feitas em 375 px. Console vazio no DevTools e no Playwright CLI em navegação limpa. As requisições do navegador ficaram no Next local, sem chamadas à API Medusa.

Skills e resultados: `frontend-design` preservou a hierarquia e os tokens do “Balcão técnico” ao tratar o checador como ferramenta da aba existente; `impeccable` aplicou Shape ao agrupamento dos campos e Harden à distinção entre dado ausente e incompatibilidade, usando as referências lidas manualmente porque o CLI não foi repetido após a falha já registrada no card #20; `image-to-code` usou as capturas existentes do anúncio como referência, sem gerar uma prévia de uma tela que não é nova; `shadcn` reutilizou Input, Checkbox e Tabs existentes, sem instalar componentes; `migrate-radix-to-base` confirmou uso de Base UI e nenhum import Radix; `emil-design-eng` manteve a resposta no lugar com `aria-live="polite"`, sem animação de layout; `web-design-guidelines` revisou os arquivos de interface, sem achados pendentes; `webapp-testing` cobriu matriz funcional e axe; `playwright-cli` percorreu GPU/SSD nas três larguras e salvou as nove capturas acima; `chrome-devtools` verificou contraste, foco, console, rede e viewport.

Metadados de defeitos, reparos, acessórios, nota fiscal, selo, requisitos de GPU e faixa de referência usam allowlist e limites. No modo mock, os exemplos são identificados como demonstração. No modo HTTP, o contrato foi documentado, mas os campos do anúncio/requisitos aguardam Back #3 e referência/histórico aguardam Back #2. O modo HTTP não foi testado na API real; nenhuma integração real é declarada. Chat e proposta ficam atrás de configuração desligada até o card #23.

## Card #20 — página do modelo com referência

`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e`: 97 testes passaram. Os testes cobrem modelo com dados, condição com menos de cinco amostras, modelo sem anúncios, rota inexistente, filtro, ordenação, tooltip por teclado e navegação do anúncio à unidade. Axe passou sem violações em 17 rotas no desktop e no mobile.

Capturas da rota `/modelo/nvidia-geforce-rtx-3060-12gb-0007`: [375 px](docs/screenshots/modelo-375.png), [768 px](docs/screenshots/modelo-768.png) e [1440 px](docs/screenshots/modelo-1440.png). No mobile, a tabela informa que pode ser deslizada; os valores mês a mês continuam disponíveis na tabela sob o gráfico.

Chrome DevTools no build de produção, 375 × 812, CPU 4×, Slow 4G e cache ignorado: LCP 2,26 s, CLS 0, sem overflow horizontal e console sem mensagens. A rota carregou 306,7 kB de JavaScript codificado em 26 recursos Next (296,3 kB transferidos); o gráfico usa SVG inline, sem biblioteca nem bundle de gráfico.

Skills e resultados: `frontend-design` definiu uma página técnica dentro da identidade existente; `impeccable` aplicou as referências Shape e Typeset, mas o carregador CLI falhou ao ser iniciado de `web`, então o contexto e as referências foram lidos manualmente e não houve nova tentativa; `image-to-code` gerou a prévia de estrutura em `docs/referencias/pagina-modelo-previa.png`; `shadcn` confirmou a tabela, tabs e tooltip existentes e que chart não está instalado, portanto foi usado SVG; `migrate-radix-to-base` confirmou Base UI e nenhum import Radix novo; `emil-design-eng` guiou tooltip instantâneo ao focar e passar o ponteiro, com teclado; `web-design-guidelines` revisou todos os arquivos de interface, corrigiu legibilidade e indicação de rolagem mobile e confirmou os estados por axe; `webapp-testing` cobriu os quatro estados e os comportamentos do modelo; `playwright-cli` percorreu e capturou a rota nos três tamanhos acima; `chrome-devtools` mediu JavaScript, LCP, CLS, overflow e console.

O modo HTTP carrega modelo e anúncios, mas não recebeu faixas nem histórico porque a API ainda não expõe esses dados. Nenhum preço de referência da API foi inventado; as amostras do mock estão identificadas como demonstração. A proposta do contrato e a dependência Back #2 constam em `docs/CONTRATO-API.md`; não houve teste na API real.

## Card #25 — custódia e Minhas vendas

O card #25 passou lint, typecheck, build e 118 testes e2e. Axe não encontrou violações em 26 rotas/estados desktop e mobile (52 verificações), além dos controles abertos. Playwright CLI percorreu lista e detalhe em 375, 768 e 1440 px. Chrome DevTools confirmou console limpo; antes do pagamento, resposta e HTML não continham endereço, identificador do vendedor nem botão de impressão; após pagamento, o endereço apareceu e a etiqueta local acionou `window.print` (interceptado). A API real não foi testada.

## Card #56 — área do vendedor e carteira

`pnpm lint`, `pnpm exec tsc --noEmit` e `pnpm build` passaram; `pnpm test:e2e` passou com 159 testes. A cobertura inclui filtro e ações por anúncio, edição persistida no mock sem publicar, desfazer pausa, confirmação de encerramento, bloqueio de reservado/vendido, carteira paginada com disputa e resposta explícita da pendência no modo HTTP.

Axe passou na lista, menu aberto, confirmação, editor e carteira. A suíte autenticada também verificou `/conta/anuncios`, `/conta/anuncios/{id}`, `/conta/vendas` e `/conta/carteira` em desktop e mobile. As capturas feitas pelo Playwright CLI estão em [anúncios 375](docs/screenshots/conta-anuncios-375.png), [768](docs/screenshots/conta-anuncios-768.png), [1440](docs/screenshots/conta-anuncios-1440.png); [vendas 375](docs/screenshots/minhas-vendas-lista-375.png), [768](docs/screenshots/minhas-vendas-lista-768.png), [1440](docs/screenshots/minhas-vendas-lista-1440.png); e [carteira 375](docs/screenshots/carteira-vendedor-375.png), [768](docs/screenshots/carteira-vendedor-768.png), [1440](docs/screenshots/carteira-vendedor-1440.png).

Chrome DevTools com o build de produção e modo vendedor mock confirmou `GET /api/conta/anuncios`, `/api/conta/vendas` e `/api/conta/carteira?page=1` em `200`, console sem avisos ou erros e nenhum overflow horizontal em 375, 768 e 1440 px. Os dados seguem identificados como demonstração. As rotas de anúncios aguardam contrato e vínculo do seller do Back #4; carteira e vendas aguardam #46 e #9. Não houve chamada à API real. A chave Pix e o saque pertencem ao próximo card #27.

Skills e resultados: `frontend-design` estendeu a navegação e o conteúdo da conta dentro do layout Balcão técnico; `impeccable` revisou layout e acabamento manualmente, pois a CLI não estava disponível; `image-to-code` usou as capturas de conta como referência e a prévia `docs/referencias/carteira-vendedor-previa.png`; `shadcn` reutilizou Tabs, Badge, DropdownMenu, Dialog e Table existentes; `migrate-radix-to-base` confirmou Base UI e nenhum import `@radix-ui/*`; `emil-design-eng` aplicou origem do menu, foco e ação de desfazer pausa; `web-design-guidelines` revisou semântica, rótulos, foco, avisos, tabelas e responsividade, com achados corrigidos; `webapp-testing` cobriu os estados e fluxos do card na suíte; `playwright-cli` percorreu as três rotas e salvou nove capturas; `chrome-devtools` verificou viewport, overflow, console e respostas da API local.

