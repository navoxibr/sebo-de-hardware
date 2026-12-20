# Relatório de qualidade (v2, "Balcão técnico")

O Lighthouse abaixo foi medido em 18/12/2026 sobre o build de produção (`next build` + `next start`), Chromium headless. Build, lint, typecheck, e2e e capturas foram atualizados em 20/12/2026.

## Testes automatizados
`pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` e `pnpm test:e2e` passaram em 20/12/2026. A suíte Playwright completa passou com 166 testes.
- Navegação, mega-menu, 404, compra protegida, redirecionamento permanente da rota antiga e páginas de confiança; sem rolagem horizontal no mobile.
- Busca, filtros pela URL (coluna lateral no desktop, gaveta e chips no mobile), ordenação, "carregar mais", sugestões e histórico.
- Produto: carrinho persistente, salvar, compartilhar, frete, peça vendida e "Avise-me", lightbox.
- Produto e vendedor: apelido, cidade/UF e data pública de entrada no mock; ficha e testes identificados como informados pelo vendedor; denúncia em sucesso de demonstração e erro; HTML sem e-mail ou CPF.
- Checkout: validação, CPF, CEP, cupom, Pix, cartão inválido e válido, peça vendida no carrinho.
- Conta: sessão e cookie `httpOnly`, redirecionamento seguro, OTP (validação, expiração, reenvio e limite de tentativas), migração de dados legados, pedidos, salvos, alertas, CRUD de endereços e privacidade; KYC com CPF inválido/repetido, modo vendedor na mesma conta, quatro status, bloqueio de publicar/sacar, arquivo acima do limite, envio válido e rejeição do upload.
- PT-BR: rótulos dos componentes, moeda, fuso de São Paulo, links do rodapé e páginas públicas de Termos e Privacidade.
- Vender: rascunho retomado, sete etapas e URL, validação por etapa, limite/ordem/alt/remoção de fotos, fotos locais quando o upload não existe, prévia compartilhada, bloqueio por identidade, publicação desligada por padrão e estados de revisão/publicação simulados.
- Card #22: busca e seleção de modelo master, pedido mock de inclusão, declaração de condição e histórico, GPU-Z/BIOS/cronômetro com alerta não bloqueante, quatro fotos, serial e piso separados do rascunho, e lista de anúncios de demonstração sem persistência. A conta mock e os percentuais não substituem contrato/API do Back.
- Card #56: lista de anúncios com filtros e ações permitidas pela API, edição que reaproveita o wizard sem publicar, pausa com desfazer, encerramento confirmado e estados reservados/vendidos bloqueados. A carteira mostra saldos e extrato paginado do mock, com lançamento retido por disputa; não apresenta chave Pix ou saque antes do card #27. O modo HTTP responde com pendência explícita para anúncios e carteira.
- Card #27: saldo disponível, a liberar, retido e sacado; chave Pix usa somente o CPF verificado e retorna apenas a forma mascarada; saque valida saldo e confirmação, mantém idempotência em retry e mostra o estado recebido da API; extrato paginado exporta CSV com neutralização de fórmulas. Fluxos de chave e saque ficam bloqueados enquanto KYC não estiver aprovado.
- Catálogo HTTP: mapeamento de produto/oferta/vendedor e regras, cálculo de preço, conversão de reais em centavos, estado reservado, chave publicável e `401` quando o segredo de revalidação está incorreto. Testes usam resposta local simulada; a API real ainda aguarda credenciais e catálogo/contrato de regras do Back.
- Acessibilidade (axe, WCAG 2.2 AA + boas práticas): 21 rotas públicas em desktop e mobile, 12 rotas da conta e 2 estados de pedido autenticados em desktop e mobile, além de estados abertos (gaveta de filtros, popover de condição, mega-menu, mini-carrinho, menus de anúncio e diálogos). O ViaCEP é simulado nos testes.

## Acessibilidade
0 violações do axe nas 42 combinações de rota pública e viewport, em `/conta/anuncios` no desktop e nos cinco estados abertos acima. No Base UI, o guarda de foco interno (`aria-hidden-focus`) é falso positivo conhecido e fica desligado só no teste de estados abertos. A análise dos estados abertos aguarda 250 ms para não medir a transição da gaveta de filtros no meio do fade.

No card #27, Axe passou no estado da carteira com KYC pendente. O extrato usa uma região de rolagem com nome acessível e a lista de movimentações substitui a tabela antes do breakpoint `xl`.

As capturas responsivas em `docs/screenshots` incluem login, KYC, conta, `/conta/anuncios`, `/compra-protegida`, `/como-testamos`, `/ajuda`, `/p/[slug]` disponível e vendido (`produto-vendedor-*`, `produto-vendido-vendedor-*`), `/termos`, `/privacidade`, `/vender` e `/vender/anunciar` em 375, 768 e 1440 px. O build ainda avisa que não encontrou valores de fallback da Mozilla Headline; a fonte principal carregou em 200 no Chromium.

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

No cadastro de anúncio, o Chrome DevTools mediu 375 × 812, CPU 4× e Fast 4G, com quatro fotos JPEG de 4 MiB selecionadas. As quatro chamadas locais de `/api/anuncios/fotos` responderam `200` e levaram cerca de 25 s cada no perfil simulado (aproximadamente 100 s no total, em sequência); a interface concluiu o rascunho em IndexedDB. A leitura do heap JS foi 16,1 MB antes e 11,1 MB depois; ela não inclui a memória nativa dos arquivos e os valores variaram durante a gravação. Console sem avisos ou erros. O trace marcou CLS 0,043, causado pelo deslocamento do rodapé ao carregar o rascunho, abaixo do limite de 0,1. O teste usou arquivos JPEG gerados localmente a partir de uma foto de produto e o endpoint mock; o upload real aguarda o contrato do Back. Em modo HTTP, sem o serviço, os arquivos permanecem no navegador e não são enviados.

## Revisão de interface
Sem `<img>` sem dimensões, `transition: all`, `onPaste`, `user-scalable=no` ou `div` clicável. `impeccable detect --json --changed`: 0 achados. Nenhuma referência `@radix-ui/*` em código do app, componentes, libs ou testes.

Playwright CLI percorreu o login em 375 × 812 e autenticou no modo mock. O Chrome DevTools confirmou console sem erros; `GET /api/sessao` respondeu `200 {"usuario":null}` para visitante. Depois do login, o cookie `sebo_sessao` foi conferido como `HttpOnly`, `Secure` e `SameSite=Lax`; o `localStorage` continha apenas o carrinho e a flag de migração, sem dados pessoais.

## Mudanças do v2 verificadas
Fundo branco; logo oficial em SVG; Mozilla Headline nos títulos; botões e campos com raio pequeno; card com foto; filtros laterais; textos profissionais; removidos faixa rolante, toupeira ilustrada, animações decorativas, blocos de cor saturada e a página `/design-system`.

## Pendências conhecidas
- Fotos: as 61 do Unsplash são ilustrativas da categoria. Antes do lançamento, trocar por fotos reais de cada peça. Categorias com poucas fotos (armazenamento 3, fontes 2, headsets 2, webcams 1) repetem imagem.
- Rotas de produto ou categoria inexistentes mostram a página de "não encontrada" com status 200 (limitação do Cache Components do Next 16).
- Textos legais e canal de atendimento dependem do cliente; o endpoint de regras e o fluxo real de custódia/contestação aguardam Back #36 e #15. Cidade/UF e data de conta do vendedor aguardam perfil público no Back (#35 e #48). O endpoint de denúncia aguarda Back #12 e #48; o modo mock não persiste relatos. A integração HTTP continua sem validação contra API real por falta de credenciais e catálogo de homologação.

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

## Card #27 — carteira do vendedor, chave Pix e saque

`pnpm lint`, `pnpm exec tsc --noEmit` e `pnpm build` passaram. `pnpm test:e2e` passou com 166 testes. Os sete testes novos cobrem bloqueio por KYC, cadastro sem enviar o CPF completo, resposta mascarada, confirmação opcional por código, saldo insuficiente sem POST, retry com a mesma chave de idempotência, clique duplo sem duplicar saque e exportação CSV com BOM e neutralização de fórmula. Axe passou no estado testado da carteira.

Capturas da carteira do vendedor: [375 px](docs/screenshots/carteira-vendedor-375.png), [768 px](docs/screenshots/carteira-vendedor-768.png) e [1440 px](docs/screenshots/carteira-vendedor-1440.png). No celular, a lista de movimentos ocupa o lugar da tabela; no desktop, descrições quebram dentro da coluna. O rótulo do grupo ativo da navegação permanece visível ao rolar o menu móvel. Nas capturas longas de 375 e 768 px, a barra inferior fixa foi escondida apenas durante a captura para não cobrir o conteúdo.

Chrome DevTools no build local: `GET /api/conta/carteira?page=1` respondeu `200`; console sem mensagens. Em 1440 px, a tabela ocupou 1000 px e as sete células permaneceram dentro das colunas; em 768 px, a lista ficou visível e não houve overflow do documento. O Chrome DevTools aplica largura mínima de 500 px nesta sessão; a viewport de 375 px e o overflow foram cobertos pelo Playwright CLI e pelo e2e, que confirmou largura do documento igual à viewport em 375, 768 e 1440 px.

Skills e resultados: `frontend-design` manteve tokens, cabeçalho e estrutura da conta existentes e organizou saldos, chave, saque e extrato; `impeccable` aplicou Shape/Typeset e Hardening manualmente; a CLI `impeccable` não está disponível nesta sessão, então não foi alegado resultado automático; `image-to-code` usou capturas existentes e gerou `docs/referencias/carteira-vendedor-saque-previa.png`, referenciada no `DESIGN.md`; `shadcn` reutilizou Table, Dialog e campos Base UI, com região de rolagem acessível; `migrate-radix-to-base` confirmou zero imports `@radix-ui/*` nos arquivos alterados; `emil-design-eng` revisou bloqueio, foco e envio de saque com prevenção de repetição; `web-design-guidelines` encontrou e ajudou a corrigir o corte do rótulo móvel e a sobreposição da tabela; `webapp-testing` cobriu os estados e fluxos da carteira no Playwright; `playwright-cli` percorreu e capturou 375, 768 e 1440 px; `chrome-devtools` verificou console, rede local, dimensões da tabela e overflow.

O front propõe os endpoints e estados em `docs/CONTRATO-API.md`. No modo HTTP, carteira, chave Pix, saque e exportação respondem com a pendência correspondente; não há fallback ao mock e nenhuma operação foi testada na API real. A integração aguarda Back #9 e #46. O registro de chave no mock recebe só `{tipo: "cpf"}` do navegador e resolve o CPF aprovado pela sessão no servidor. O mock não representa transferência Pix real.

